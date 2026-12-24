import type { IAutoMovieRigidTransform, IAutoMovieRigSolid, IAutoMovieRigSurface } from "@automovie/interface";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { turnBy } from "../test/trial/turnBy";
import { touchedArea } from "./touchedArea";

/** A site at the top of its link that faces up, on a solid with a turn. */
const areaAt = (surface: IAutoMovieRigSurface, solid: object | null, depth: number, transform: IAutoMovieRigidTransform = TRIAL_ORIGIN): number | null =>
  touchedArea(
    { surface, on: { type: "link", id: "one", frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    solid === null ? null : ({ id: "solid", material: "any", transform, ...solid } as IAutoMovieRigSolid),
    depth,
  );
const SOLID: IAutoMovieRigSurface = { type: "solid", solid: "solid" };
const LYING: IAutoMovieRigidTransform = { ...TRIAL_ORIGIN, rotation: turnBy("x", 90) };
const exact: number = 1e-12;

describe("The area over which a surface lies on what it goes into", (): void => {
  test("a flat patch bears with all of itself, and a point or a sharp edge with nothing", (): void => {
    const outline = [{ x: 0, z: 0 }, { x: 0.2, z: 0 }, { x: 0.2, z: 0.1 }, { x: 0, z: 0.1 }];
    for (const depth of [0, 0.5]) near(areaAt({ type: "patch", outline }, null, depth)!, 0.02, exact, "the patch");
    const points = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
    for (const surface of [{ type: "point" }, { type: "line", points, closed: false, radius: 0 }] as const)
      if (areaAt(surface, null, 0.1) !== null) throw new Error(surface.type);
  });

  test("a ball shows the circle of its cap, up to half of itself", (): void => {
    for (const [depth, squared] of [[0, 0], [0.05, 0.05 * 0.35], [0.2, 0.04], [0.3, 0.04]] as const)
      near(areaAt(SOLID, { kind: "sphere", radius: 0.2 }, depth)!, Math.PI * squared, exact, `${depth} m`);
  });

  test("a lying limb shows its length, and a standing one only its end", (): void => {
    const limb = { kind: "capsule", radius: 0.1, halfLength: 0.5 };
    near(areaAt(SOLID, limb, 0.1, LYING)!, 0.2 + Math.PI * 0.01, exact, "lying");
    near(areaAt(SOLID, limb, 0.1)!, Math.PI * 0.01, exact, "standing");
  });

  test("a box shows its face when it is flat, and the wedge below the plane when it is tilted", (): void => {
    const box = { kind: "box", halfExtents: { x: 0.1, y: 0.1, z: 0.3 } };
    near(areaAt(SOLID, box, 0)!, 0.2 * 0.6, exact, "flat");
    // On its edge a square is twice as wide as it is deep.
    near(areaAt(SOLID, box, 0.05, { ...TRIAL_ORIGIN, rotation: turnBy("z", 45) })!, 0.1 * 0.6, exact, "on its edge");
  });

  test("a closed surface of triangles is read as its corners and sides", (): void => {
    // Four corners, one of them on top.
    const positions = Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 1, 0, 1, 0);
    const mesh = { kind: "mesh", positions, indices: Uint32Array.of(0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0), closed: true };
    near(areaAt(SOLID, mesh, 0.5)!, 2 / 4, exact, "half the height shows a quarter of the ground");
  });
});
