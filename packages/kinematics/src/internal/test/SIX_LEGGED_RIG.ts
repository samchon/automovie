import type { IAutoMovieRig, IAutoMovieRigidTransform } from "@automovie/interface";

const LEGS: readonly number[] = [0, 1, 2, 3, 4, 5];

function about(degrees: number): IAutoMovieRigidTransform["rotation"] {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

/** A hub with six equal legs of two hinges, 60 degrees apart. A turn by 60 degrees maps it onto itself. */
export const SIX_LEGGED_RIG: IAutoMovieRig = {
  type: "rig",
  id: "six-legged",
  location: { file: "rigs.ts", line: 5, column: 1 },
  links: [{ id: "hub", mass: null, solids: [] }, ...LEGS.flatMap((leg) => ["upper", "lower"].map((part) => ({ id: `${part}-${leg}`, mass: null, solids: [] })))],
  joints: LEGS.flatMap((leg) => ["upper", "lower"].map((part) => ({
    id: `${part}-${leg}`, parent: part === "upper" ? "hub" : `upper-${leg}`, child: `${part}-${leg}`,
    frame: part === "upper"
      ? { position: { x: 0.4 * Math.sin((leg * Math.PI) / 3), y: 0, z: 0.4 * Math.cos((leg * Math.PI) / 3) }, rotation: about(60 * leg) }
      : { position: { x: 0, y: 0, z: 0.5 }, rotation: about(0) },
    motion: {
      type: "axes" as const,
      axes: [{ id: "turn", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: { least: -80, most: 120 }, rest: part === "upper" ? -20 : 70 }],
    },
  }))),
  sites: LEGS.map((leg) => ({
    id: `tip-${leg}`,
    on: { type: "link" as const, id: `lower-${leg}`, frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: about(0) } },
    surface: { type: "point" as const },
  })),
  ends: LEGS.map((leg) => ({
    id: `leg-${leg}`, from: "hub", site: `tip-${leg}`,
    rest: { position: { x: 0.9 * Math.sin((leg * Math.PI) / 3), y: -0.4, z: 0.9 * Math.cos((leg * Math.PI) / 3) }, rotation: about(60 * leg) },
  })),
  carriers: [{ link: "hub", ends: LEGS.map((leg) => `leg-${leg}`) }],
  symmetries: [{
    id: "next",
    map: { type: "turn", point: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 1, z: 0 }, angle: 60 },
    parts: LEGS.flatMap((leg) => ["upper", "lower", "tip", "leg"].map((part) => ({ from: `${part}-${leg}`, to: `${part}-${(leg + 1) % 6}` }))),
    values: [],
  }],
};
