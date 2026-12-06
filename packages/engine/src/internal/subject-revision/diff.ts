import { IAutoMovieSubjectArtifact, IAutoMovieSubjectChange, IAutoMovieSubjectDescription, type IAutoMovieSubjectDiff } from "@automovie/interface";
import { AutoMovieEngineSubjectDiffDefaultTolerance } from "../../constants/AutoMovieEngineSubjectDiffDefaultTolerance";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { memberSummary } from "../subject-description/memberSummary";
import { changeOf } from "./changeOf";
import { indexRevision } from "./indexRevision";
import type { IRevision } from "./IRevision";
import { placementOf } from "./placementOf";
import { shapeOf } from "./shapeOf";
import { tolerantEqual } from "./tolerantEqual";

export function diff(
  beforeArtifact: IAutoMovieSubjectArtifact,
  afterArtifact: IAutoMovieSubjectArtifact,
  tolerance: number = AutoMovieEngineSubjectDiffDefaultTolerance,
): IAutoMovieSubjectDiff {
  if (tolerance < 0)
    throw new RangeError("Subject diff tolerance must be non-negative.");
  const before: IRevision = indexRevision(beforeArtifact);
  const after: IRevision = indexRevision(afterArtifact);
  const ids: string[] = [
    ...new Set([...before.inventory.keys(), ...after.inventory.keys()]),
  ].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
  const added: IAutoMovieSubjectChange[] = [];
  const removed: IAutoMovieSubjectChange[] = [];
  const moved: IAutoMovieSubjectChange[] = [];
  const reshaped: IAutoMovieSubjectChange[] = [];
  const unchanged: string[] = [];
  for (const id of ids) {
    const previous: IAutoMovieSubjectDescription | undefined =
      before.inventory.get(id);
    const next: IAutoMovieSubjectDescription | undefined =
      after.inventory.get(id);
    if (previous === undefined) {
      added.push(changeOf(null, next!, before, after));
      continue;
    }
    if (next === undefined) {
      removed.push(changeOf(previous, null, before, after));
      continue;
    }
    const placementChanged: boolean = !tolerantEqual(
      placementOf(previous),
      placementOf(next),
      tolerance,
    );
    const shapeChanged: boolean = !tolerantEqual(
      shapeOf(before, previous),
      shapeOf(after, next),
      tolerance,
    );
    if (!placementChanged && !shapeChanged) {
      unchanged.push(id);
      continue;
    }
    const change: IAutoMovieSubjectChange = changeOf(
      previous,
      next,
      before,
      after,
    );
    if (placementChanged) moved.push(change);
    if (shapeChanged) reshaped.push(change);
  }
  return {
    version: 1,
    fromRevision: beforeArtifact.revision,
    toRevision: afterArtifact.revision,
    tolerance,
    added,
    removed,
    moved,
    reshaped,
    unchanged: memberSummary(unchanged, 0),
  };
}
