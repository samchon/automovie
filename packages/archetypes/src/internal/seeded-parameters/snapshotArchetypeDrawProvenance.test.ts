import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { IArchetypeDrawState } from "./IArchetypeDrawState";
import { snapshotArchetypeDrawProvenance } from "./snapshotArchetypeDrawProvenance";

test("copies the provenance indexes so later draws leave the snapshot unchanged", (): void => {
  const band: IAutoMovieArchetypeBand = { minimum: 1, maximum: 2, unit: "m", source: "fixture" };
  const state: IArchetypeDrawState<"width" | "mass"> = {
    units: { width: "m", mass: "kg" },
    root: null,
    fixed: {},
    values: { width: 1.5, mass: 2 },
    bands: { width: band },
    models: { size: "large" },
    figures: { mass: "size" },
    given: { width: "m", mass: "kg" },
  };
  const snapshot = snapshotArchetypeDrawProvenance(state);
  assert.deepEqual(snapshot, {
    bands: { width: band },
    models: { size: "large" },
    figures: { mass: "size" },
    units: { width: "m", mass: "kg" },
  });
  delete state.bands.width;
  state.models.finish = "oak";
  state.figures.width = "finish";
  delete state.given.mass;
  assert.deepEqual(snapshot, {
    bands: { width: band },
    models: { size: "large" },
    figures: { mass: "size" },
    units: { width: "m", mass: "kg" },
  });
});
