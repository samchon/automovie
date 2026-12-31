import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { weldDistance } from "../mesh-topology/weldDistance";
import { partModelRecord } from "../model-compiler/partModelRecord";
import { prepareRelationApart } from "../model-relation/prepareRelationApart";
import { prepareRelationKinematics } from "../model-relation/prepareRelationKinematics";
import { prepareRelationThings } from "../model-relation/prepareRelationThings";
import { searchRelationWorst } from "../model-relation/searchRelationWorst";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { modelState } from "../model-runtime/modelState";
import { poseModel } from "../model-runtime/poseModel";
import { resolvePartFits } from "./resolvePartFits";

type Feature = IAutoMovieModelProducts.IFeature;
type Path = readonly (string | number)[];

/** Keep the allowance fixed while the two solids move through the sampled poses. */
export function checkPartFits(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
): IAutoMovieModelProducts["fits"] {
  let check: ReturnType<typeof prepare> | undefined;
  return resolvePartFits(compiled, issues, (first, second, depth, path) =>
    issues.attempt("model.fit", path, () => (check ??= prepare())(first, second, depth, path)));

  function prepare(): (first: string, second: string, depth: number, path: Path) => void {
    const record = partModelRecord(compiled);
    const resolve = prepareRelationThings({
      ...record,
      features: compiled.features.map((f): Feature => ({ ...f, source: { path: [f.partId] } })),
    });
    const reader = prepareRelationKinematics(record, modelState(record), poseModel(record));
    reader.ensureRest();
    return (first, second, depth, path) => {
      const a = resolve(first);
      const b = resolve(second);
      if (reader.fullSweptApart(a, b) > 0) return;
      for (const gap of reader.collectUnread(a, b))
        issues.warn("model.fit", "undecided", path, `The samples cannot cover all travel of ${gap.id}.`,
          gap.id, "Supply a bounded motion for this joint.");
      const all = reader.collectDrivers(a, b);
      const prune = reader.canPrune(all);
      const drivers = prune ? reader.filterActiveDrivers(a, b, all) : all;
      const measure = prepareRelationApart(a, b, -depth);
      const near = weldDistance(depth);
      const worst = searchRelationWorst(drivers, near, (at) => measure(reader.poseOf(at)),
        prune ? (assigned, interior) =>
          -depth - reader.apartLowerBound(a, b, drivers, assigned, interior) : null);
      if (worst && worst.miss.missing > near)
        issues.tell("model.fit", "range", path,
          `${first} and ${second} exceed the fit by ${worst.miss.missing} m at ${JSON.stringify(reader.stateOf(worst.at))}.`,
          worst.miss.missing);
    };
  }
}
