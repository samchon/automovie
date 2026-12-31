import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { HUMAN_FEATURES } from "./HUMAN_FEATURES";
import { humanFeatureFactory } from "./humanFeatureFactory";

/** Resolve drawing choices once for the bind frame, after joint placement. */
export function prepareHumanFeatures(
  selections: IAutoMovieHumanParts["features"],
  factories: IAutoMovieHumanPartFactories | undefined,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  measurements: IAutoMovieHumanBodyMeasures,
  identity: IAutoMovieHumanHeadIdentity,
  accuracyMm: number,
  notes: IAutoMovieConstructionDiagnostic[],
): IFeatures | undefined {
  if (!selections?.length) return undefined;
  const choices: Map<string, IAutoMovieHumanParts.IFeature> = new Map<string, IAutoMovieHumanParts.IFeature>();
  for (const choice of selections) {
    const { region, factory, side } = choice;
    if (
      factory === "anatomical" ||
      region === "jaw" ||
      region === "globe" ||
      region === "teeth"
    )
      continue;
    if (!HUMAN_FEATURES[region]) choices.set(region, choice);
    else if (side) choices.set(region + "." + side, choice);
    else {
      choices.set(region + ".left", choice);
      choices.set(region + ".right", choice);
    }
  }
  if (!choices.size) return undefined;
  const frame: IAutoMovieHumanPartFactories.IFeatureFrame = { joints, accuracyMm };
  function draw<K extends Region>(
    destination: IAutoMovieConstructionDiagnostic[],
    region: K,
    side: AutoMovieBodySide | undefined,
    sites: IAutoMovieHumanPartFactories.IFeatureInput<K>["sites"],
    anatomical: () => IAutoMovieHumanPartFactories.IFeatureParts[K],
    valid?: (
      part: IAutoMovieHumanPartFactories.IFeatureParts[K],
      reject: (reason: string) => false,
      report: (note: IAutoMovieConstructionDiagnostic) => void,
    ) => boolean,
  ): IAutoMovieHumanPartFactories.IFeatureParts[K] {
    const selection: IAutoMovieHumanParts.IFeature | undefined = choices.get(
      side ? region + "." + side : region,
    );
    if (!selection) return anatomical();
    const builder: IAutoMovieHumanPartFactories.IFeatureBuilder<K> | undefined = humanFeatureFactory(
      region,
      selection.factory,
      factories,
    );
    const node: string = side === "right" ? region + ".right" : region;
    const source: string = `${selection.factory}@${selection.revision} on ${side ? side + " " : ""}${region}`;
    const report = (note: IAutoMovieConstructionDiagnostic): void => {
      destination.push({ ...note, node, detail: `${source}. ${note.detail}` });
    };
    const unavailable = (reason: string): void => report({
      node,
      contract: "requested facial profile",
      detail: `Could not draw the requested profile. ${reason} Kept the measured profile.`,
    });
    if (!builder || builder.revision !== selection.revision) {
      unavailable(builder ? `The registered revision is ${builder.revision}.` : "No matching builder is registered.");
      return anatomical();
    }
    let original: IAutoMovieHumanPartFactories.IFeatureParts[K] | undefined;
    let measuring: boolean = false;
    const measured = (): IAutoMovieHumanPartFactories.IFeatureParts[K] => {
      measuring = true;
      original ??= anatomical();
      measuring = false;
      return original;
    };
    // The two opening cutters contain only sampled points and dimensions.
    // A builder can edit its copy in place. Keep the measured wall intact
    // for both the join comparison and a rejected attachment.
    let editable: IAutoMovieHumanPartFactories.IFeatureParts[K] | undefined;
    const supply = region === "socket" || region === "nostril"
      ? () => {
          editable ??= structuredClone(measured());
          return editable;
        }
      : measured;
    let operation: string = "preparing the profile";
    let reason: string = "The profile did not preserve its anchors.";
    const reject = (detail: string): false => {
      reason = detail;
      return false;
    };
    try {
      const result: IAutoMovieHumanPartFactories.IFeatureParts[K] = builder.prepare({
        selection, side, measurements, identity, frame, sites, anatomical: supply, report,
      });
      operation = "fitting the attachment";
      if (!valid || valid(result, reject, report)) return result;
    } catch (error) {
      // A failure in the underlying anatomy belongs to the head fit.
      // Only the selected feature can be omitted independently.
      if (measuring || !(error instanceof RangeError)) throw error;
      unavailable(`Failed while ${operation}. ${error.message}`);
      return measured();
    }
    report({
      node,
      contract: "compatible facial joins",
      detail: `${reason} Kept the measured profile.`,
    });
    return measured();
  }
  const has = (region: Region): boolean => HUMAN_FEATURES[region]
    ? choices.has(region + ".left") || choices.has(region + ".right")
    : choices.has(region);
  // A shared layout keeps only this binder. A later drawing can use
  // the same choices without writing into an earlier result.
  const reportTo = (destination: IAutoMovieConstructionDiagnostic[]): IFeatures => ({
    has,
    reportTo,
    draw: (region, side, sites, anatomical, valid) =>
      draw(destination, region, side, sites, anatomical, valid),
  });
  return reportTo(notes);
}

type Region = Exclude<IAutoMovieHumanParts.Feature, "jaw" | "globe" | "teeth">;

interface IFeatures {
  readonly reportTo: (notes: IAutoMovieConstructionDiagnostic[]) => IFeatures;
  readonly has: (region: Region) => boolean;
  readonly draw: <K extends Region>(
    region: K,
    side: AutoMovieBodySide | undefined,
    sites: IAutoMovieHumanPartFactories.IFeatureInput<K>["sites"],
    anatomical: () => IAutoMovieHumanPartFactories.IFeatureParts[K],
    valid?: (
      part: IAutoMovieHumanPartFactories.IFeatureParts[K],
      reject: (reason: string) => false,
      report: (note: IAutoMovieConstructionDiagnostic) => void,
    ) => boolean,
  ) => IAutoMovieHumanPartFactories.IFeatureParts[K];
}
