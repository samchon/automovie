import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBunkBed } from "../../../templates/furniture/AutoMovieArchetypeBunkBed";
import type { M } from "./M";
import { assemble } from "./assemble";
import { block } from "./block";
import { box } from "./box";
import { facing } from "./facing";
import { grip } from "./grip";
import { ledge } from "./ledge";
import { minus } from "./minus";
import { pad } from "./pad";
import { plus } from "./plus";
import { quotient } from "./quotient";
import { times } from "./times";
import { tube } from "./tube";

type Dimension = Exclude<AutoMovieArchetypeBunkBed.Dimension, "mass">;

const BUILD = {
  post: 0.05,
  bar: 0.03,
  base: 0.03,
  guardMattress: 0.19,
  guardRise: 0.13,
  guardGap: 0.38,
  rung: 0.03,
  rungSpacing: 0.3,
  gripSide: 0.03,
  gripEnd: 0.15,
};

const REFERENCE: Readonly<Record<Dimension, number>> = {
  width: 0.9,
  length: 2,
  overallLength: 2.06,
  overallWidth: 0.97,
  height: 1.57,
  gap: 0.91,
  clearance: 0.2,
  thickness: 0.15,
};

export function declareBunkBedPart(
  params: AutoMovieArchetypeBunkBed.IPartParams = {},
): IAutoMoviePartAssembly {
  const build = { ...BUILD, ...params.build };
  const rungs = params.rungs ?? 4;
  const width: M = params.width ?? REFERENCE.width;
  const length: M = params.length ?? REFERENCE.length;
  const height: M = params.height ?? REFERENCE.height;
  const thickness: M = params.thickness ?? REFERENCE.thickness;
  const overallLength: M = params.overallLength ?? REFERENCE.overallLength;
  const overallWidth: M = params.overallWidth ?? REFERENCE.overallWidth;
  const gap: M = params.gap ?? REFERENCE.gap;
  const clearance: M = params.clearance ?? REFERENCE.clearance;
  const x = times(0.5, width);
  const z = times(0.5, length);
  const postX = times(0.5, minus(overallWidth, build.post));
  const postZ = times(0.5, minus(overallLength, build.post));
  const upper = plus(clearance, gap);
  const guard = plus(upper, minus(plus(build.guardMattress, build.guardRise), times(0.5, build.bar)));
  const rail = times(2, postZ);
  const ladderX = plus(postX, times(0.5, minus(build.post, build.rung)));
  const stileZ = minus(postZ, build.guardGap);
  const step = minus(build.guardGap, times(0.5, build.post));
  const rungSolids: Record<string, ReturnType<typeof tube>> = {};
  const rungSites: Record<string, ReturnType<typeof grip>> = {};
  for (let index = 0; index < rungs; index++) {
    const y = times(plus(index, 0.5), quotient(upper, rungs));
    rungSolids[`rung${index}`] = tube(
      "pine",
      [times(0.5, build.rung), 0],
      step,
      [ladderX, y, stileZ],
      { turn: facing("+z", "+y"), weight: { type: "allocated", share: 0.02 } },
    );
    rungSites[`rung${index}`] = grip(
      step,
      times(0.5, build.rung),
      [ladderX, y, plus(stileZ, times(0.5, step))],
      facing("+x", "+y"),
    );
  }
  const kg = params.mass ?? 55;
  const sites = {
    ...bedSites(width, length, plus(clearance, thickness)),
    upperTop: pad([width, length], [0, plus(upper, thickness), 0], facing("+y"), {}, "top"),
    guardGrip: grip(rail, times(0.5, build.bar), [times(-1, postX), guard, 0], facing("-x", "+z")),
    ladderGrip: grip(guard, times(0.5, build.rung), [ladderX, times(0.5, guard), stileZ], facing("+x", "+y")),
    ...cornerGrips(
      minus(x, build.gripSide),
      minus(z, build.gripEnd),
      minus(clearance, times(0.5, build.base)),
      build.base,
      "z",
      times(2, build.gripEnd),
    ),
    ...rungSites,
  };
  const weight = shareValue(1);
  return assemble({
    members: {
      body: {
        solids: {
          post: box("pine", [build.post, height, build.post], [0, 0, 0], {
            copies: cornerCopies(postX, postZ, times(0.5, height)),
            weight,
            color: "#c8a77a",
          }),
          baseLower: block("pine", [times(-1, x), minus(clearance, build.base), times(-1, z)], [x, clearance, z], { weight, color: "#c8a77a" }),
          baseUpper: block("pine", [times(-1, x), minus(upper, build.base), times(-1, z)], [x, upper, z], { weight, color: "#c8a77a" }),
          mattressLower: block("polyurethaneFoam", [times(-1, x), clearance, times(-1, z)], [x, plus(clearance, thickness), z], { weight, color: "#d9cfae" }),
          mattressUpper: block("polyurethaneFoam", [times(-1, x), upper, times(-1, z)], [x, plus(upper, thickness), z], { weight, color: "#d9cfae" }),
          guardLeft: tube("pine", [times(0.5, build.bar), 0], minus(rail, build.guardGap), [postX, guard, times(-1, postZ)], { turn: facing("+z"), weight, color: "#c8a77a" }),
          guardRight: tube("pine", [times(0.5, build.bar), 0], rail, [times(-1, postX), guard, times(-1, postZ)], { turn: facing("+z"), weight, color: "#c8a77a" }),
          ladder: tube("pine", [times(0.5, build.rung), 0], guard, [ladderX, 0, stileZ], { weight, color: "#c8a77a" }),
          ...rungSolids,
        },
        sites,
      },
    },
    pairs: [
      ["leftSide", "rightSide"],
      ["frontLeftGrip", "frontRightGrip"],
      ["rearLeftGrip", "rearRightGrip"],
    ],
    totalKg: kg,
    ...(params.drawings === undefined ? {} : { drawings: params.drawings }),
  });
}

function shareValue(value: number): { readonly type: "allocated"; readonly share: number } {
  return { type: "allocated", share: value };
}

function bedSites(width: M, length: M, height: M) {
  const half = times(0.5, width);
  return {
    top: pad([width, length], [0, height, 0], facing("+y"), {}, "top" as const),
    leftSide: pad([length, half], [half, height, 0], facing("+y", "-z"), {}, "seat" as const),
    rightSide: pad([length, half], [times(-1, half), height, 0], facing("+y", "+z"), {}, "seat" as const),
  };
}

function cornerCopies(x: M, z: M, y: M) {
  return {
    frontLeft: [x, y, z] as const,
    frontRight: [times(-1, x), y, z] as const,
    rearLeft: [x, y, times(-1, z)] as const,
    rearRight: [times(-1, x), y, times(-1, z)] as const,
  };
}

function cornerGrips(x: M, z: M, y: M, thickness: M, along: "x" | "z", length: M) {
  return Object.fromEntries(
    ([
      ["frontLeftGrip", 1, 1],
      ["frontRightGrip", -1, 1],
      ["rearLeftGrip", 1, -1],
      ["rearRightGrip", -1, -1],
    ] as const).map(([name, side, end]) => [
      name,
      ledge(length, thickness, [times(side, x), y, times(end, z)], facing("-y", along === "x" ? "+x" : "+z")),
    ]),
  );
}
