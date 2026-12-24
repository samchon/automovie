import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type { IAutoMovieProductionTtsReceipt } from "@automovie/interface";

import type { ILineSource } from "./ILineSource";
import { readLinePhonemes } from "./readLinePhonemes";
import { readLineRecord } from "./readLineRecord";

/**
 * Read the receipt of a generated line: what every record of a line states, and
 * the request and revision of its generator. Any other spoken line has an
 * `IAutoMovieProductionLineReceipt`, which `admitRecordedLine` admits.
 *
 * A field that is missing or of another type is blank in the result, with a finding.
 * The key of the request is recomputed where the request is whole.
 */
export function parseReceipt(
  source: ILineSource,
): IAutoMovieProductionTtsReceipt {
  const { record, findings }: ILineSource = source;
  const { aligner, phonemeChunks, ...rest }: Record<string, unknown> = record;
  let whole: boolean = typeof record.text === "string" && record.text !== "";
  function tell(path: string, reason: string): void {
    findings.push({ path, reason });
  }
  function words(field: string): string {
    const stated: unknown = record[field];
    if (typeof stated === "string" && stated !== "") return stated;
    if (field === "model" || field === "modelRevision") whole = false;
    tell(field, "It must be a nonempty string and was left blank.");
    return "";
  }
  function conditioning(): IAutoMovieProductionTtsReceipt.IConditioning {
    const stated: Record<string, unknown> = asRecord(record.conditioning) ?? {};
    const voice: unknown =
      stated.mode === "voice"
        ? stated.voice
        : stated.mode === "reference-audio"
          ? stated.referenceDigest
          : undefined;
    if (typeof voice === "string" && voice !== "")
      return stated as unknown as IAutoMovieProductionTtsReceipt.IConditioning;
    whole = false;
    tell(
      "conditioning",
      'It must be { mode: "voice", voice } or { mode: "reference-audio", referenceDigest } with a nonempty string and was left blank.',
    );
    return { mode: "voice", voice: "" };
  }
  function inferenceArguments(): IAutoMovieProductionTtsReceipt["inferenceArguments"] {
    const stated: Record<string, unknown> | null = asRecord(
      record.inferenceArguments,
    );
    const kept: [string, unknown][] = Object.entries(stated ?? {}).filter(
      ([, argument]: [string, unknown]): boolean =>
        typeof argument === "string" ||
        typeof argument === "boolean" ||
        typeof argument === "number",
    );
    if (stated === null || kept.length !== Object.keys(stated).length) {
      whole = false;
      tell(
        "inferenceArguments",
        "It must be an object of string, number and boolean values. Whatever else it holds was left out.",
      );
    }
    return Object.fromEntries(
      kept,
    ) as IAutoMovieProductionTtsReceipt["inferenceArguments"];
  }

  if (record.version !== 7)
    tell(
      "version",
      `The receipt is of version ${JSON.stringify(record.version ?? null)} and was read as version 7.`,
    );
  const spoken: ReturnType<typeof readLineRecord> = readLineRecord(
    source,
    "pcmDigest",
  );
  const request: Pick<
    IAutoMovieProductionTtsReceipt,
    "text" | "model" | "modelRevision" | "conditioning" | "inferenceArguments"
  > = {
    text: spoken.text,
    model: words("model"),
    modelRevision: words("modelRevision"),
    conditioning: conditioning(),
    inferenceArguments: inferenceArguments(),
  };
  const cacheKey: string = words("cacheKey");
  if (whole && cacheKey !== "") {
    const computed: string = AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize([
        request.text,
        request.model,
        request.modelRevision,
        request.conditioning,
        request.inferenceArguments,
      ]),
    );
    if (cacheKey !== computed)
      tell(
        "cacheKey",
        `The receipt records ${cacheKey}, but its request gives ${computed}, so one of the two was changed.`,
      );
  }
  const generatedAt: string = words("generatedAt");
  const provenance: Record<string, unknown> | null = asRecord(
    record.generatorProvenance,
  );
  if (provenance === null)
    tell("generatorProvenance", "It must be an object and was left blank.");
  const assets: boolean = Array.isArray(record.runtimeAssets);
  if (!assets) tell("runtimeAssets", "It must be an array and was left blank.");
  const aligned: Record<string, unknown> | null = asRecord(aligner);
  const alignerKnown: boolean =
    typeof aligned?.model === "string" && typeof aligned.revision === "string";
  if (aligner !== undefined && !alignerKnown)
    tell(
      "aligner",
      "It must be { model, revision } with string values and was left out.",
    );
  const chunks: IAutoMovieProductionTtsReceipt["phonemeChunks"] =
    readLinePhonemes(phonemeChunks, source.frames, findings);
  return {
    ...(rest as unknown as Partial<IAutoMovieProductionTtsReceipt>),
    version: 7,
    ...spoken,
    ...request,
    cacheKey,
    generatorProvenance:
      provenance === null
        ? { cost: "", consumer: { kind: "dialogue-synthesis", reason: "" } }
        : (provenance as unknown as IAutoMovieProductionTtsReceipt.IGeneratorProvenance),
    generatedAt,
    pcmDigest: source.digest,
    ...(chunks === undefined ? {} : { phonemeChunks: chunks }),
    ...(alignerKnown
      ? { aligner: aligner as IAutoMovieProductionTtsReceipt.IAligner }
      : {}),
    runtimeAssets: assets
      ? (record.runtimeAssets as IAutoMovieProductionTtsReceipt.IRuntimeAsset[])
      : [],
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
