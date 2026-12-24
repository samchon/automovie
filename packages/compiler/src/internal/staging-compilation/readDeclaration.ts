import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerReference,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "./IPasses";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/** A staging in numbers, with what each of its statements depends on. */
interface IRead {
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
}

/**
 * Admit the rigs and put numbers in place of names.
 *
 * The staging is read although a rig was refused, so that one answer holds every fault of
 * the declaration.
 */
export function readDeclaration(props: {
  readonly passes: Pick<IPasses, "admitRig" | "readStaging" | "findReads">;
  readonly staging: IAutoMovieStaging;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig>;
}): IAutoMovieStagingResult<IRead> {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const rigs: Record<string, IAutoMovieResolvedRig | null> = {};
  props.staging.bodies.forEach((body: IAutoMovieStagingBody, index: number): void => {
    rigs[body.id] = null;
    const here: readonly (string | number)[] = ["bodies", index, "rig"];
    const inPlace: boolean = body.rig.type === "rig";
    // A fault inside another declaration lies there. The body names it as its cause.
    const place = (error: Finding): Finding =>
      inPlace
        ? { ...error, segments: [...here, ...error.segments] }
        : { ...error, segments: here, causes: [{ ...error, via: [{ segments: here }, ...(error.via ?? [])] }] };
    const found: IAutoMovieStagingResult<IAutoMovieRig> =
      body.rig.type === "rig" ? { success: true, value: body.rig } : props.rig(body.rig);
    if (!found.success) {
      errors.push(...found.errors.map(place));
      return;
    }
    warnings.push(...(found.warnings ?? []).map(place));
    const admitted: IAutoMovieStagingResult<IAutoMovieResolvedRig> = props.passes.admitRig(
      `${props.staging.id}/${body.id}`,
      { rig: found.value },
    );
    if (admitted.success) rigs[body.id] = admitted.value;
    else errors.push(...admitted.errors.map(place));
  });

  const staging: IAutoMovieStagingResult<IAutoMovieResolvedStaging> = props.passes.readStaging(
    props.staging.id,
    { staging: props.staging, rigs },
  );
  if (!staging.success) errors.push(...staging.errors);
  if (!staging.success || errors.length > 0) return { success: false, value: null, errors };

  const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = props.passes.findReads(
    props.staging.id,
    { staging: staging.value },
  );
  if (!reads.success) return reads;
  return {
    success: true,
    value: { staging: staging.value, reads: reads.value },
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
