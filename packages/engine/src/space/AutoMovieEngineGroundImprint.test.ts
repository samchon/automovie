import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineGroundImprint } from "../index";

test("A concave sole leaves an imprint within its outline at pressure-derived depth", (): void => {
  function square(x: number): readonly IAutoMovieVector3[] {
    return [
      { x, y: 1, z: 3 },
      { x, y: 1, z: 5 },
      { x: x + 2, y: 1, z: 5 },
      { x: x + 2, y: 1, z: 3 },
    ];
  }

  const ground: IAutoMovieMotionGround = {
    height: (): number => 1,
    normal: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
  };
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.01,
    compression: 1,
    depth: 0.5,
    repose: 45,
    spacing: 1,
  };
  const first: AutoMovieEngineGroundImprint.IContact = {
    start: 1,
    end: 2,
    load: 320,
    outline: (): readonly IAutoMovieVector3[] => [
      { x: 0, y: 1, z: 0 },
      { x: 5, y: 1, z: 0 },
      { x: 5, y: 1, z: 2 },
      { x: 2, y: 1, z: 2 },
      { x: 2, y: 1, z: 5 },
      { x: 0, y: 1, z: 5 },
    ],
  };
  const second: AutoMovieEngineGroundImprint.IContact = {
    start: 2,
    end: 3,
    load: 40,
    outline: (): readonly IAutoMovieVector3[] => square(3),
  };
  const result = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [first, second],
  });
  if (!result.success) throw new Error(result.fix);
  const pressed: IAutoMovieMotionGround = result.value.at(1);
  assert.equal(
    (() =>
    nclose(result.value.prints[0]!.depth, 0.2, 1e-12) &&
    nclose(pressed.height(2, 1), 0.8, 1e-12) &&
    nclose(pressed.height(1, 4), 0.8, 1e-12) &&
    nclose(pressed.height(4, 1), 0.8, 1e-12))(),
    true,
    "interior depths remain equal across the slab join",
  );
  assert.equal(
    (() =>
    nclose(pressed.height(0.5, 0.5), 0.95, 1e-12) &&
    nclose(pressed.height(2, 2), 1, 1e-12) &&
    pressed.normal?.(2, 2) === null)(),
    true,
    "corner interpolation and concave boundary",
  );
  assert.equal(
    (() =>
    nclose(pressed.height(4, 4), 1, 1e-12) &&
    nclose(pressed.normal?.(4, 4)?.y ?? 0, 1, 1e-12) &&
    nclose(result.value.at(3).height(4, 4), 0.9, 1e-12) &&
    nclose(pressed.height(4, 4), 1, 1e-12))(),
    true,
    "the first imprint leaves the notch open",
  );
  const rejected = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [
      first,
      { ...second, outline: (): readonly IAutoMovieVector3[] => square(1) },
    ],
  });
  assert.equal(
    (() => !rejected.success && rejected.axis === "contacts[1].outline")(),
    true,
    "intersecting interiors are refused",
  );
});
