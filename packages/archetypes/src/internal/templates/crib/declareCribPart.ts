import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeCrib } from "../../../templates/furniture/AutoMovieArchetypeCrib";
import type { M } from "./M";
import { assemble } from "./assemble";
import { block } from "./block";
import { box } from "./box";
import { facing } from "./facing";
import { grip } from "./grip";
import { ledge } from "./ledge";
import { pad } from "./pad";
import { share } from "./share";
import { tube } from "./tube";

interface Params {
  readonly width?: M;
  readonly length?: M;
  readonly height?: M;
  readonly rail?: M;
  readonly thickness?: M;
  readonly mass?: number;
  readonly sideSlats?: number;
  readonly endSlats?: number;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const INCH = 0.0254;
const POST = 0.05;
const SLAT = 0.02;
const BAR = 0.03;
const DECK = 0.02;

export function declareCribPart(params: AutoMovieArchetypeCrib.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const width: M = p.width ?? 28 * INCH;
  const length: M = p.length ?? 52.375 * INCH;
  const height: M = p.height ?? 35 * INCH;
  const rail: M = p.rail ?? 26 * INCH;
  const thickness: M = p.thickness ?? 6 * INCH;
  const x = times(0.5, width);
  const z = times(0.5, length);
  const support = sub(height, rail);
  const postX = x;
  const postZ = z;
  const outerX = add(x, POST);
  const outerZ = add(z, POST);
  const topRailY = sub(height, 0.015);
  const gripY = sub(support, 0.01);
  const sideSlats = p.sideSlats ?? 17;
  const endSlats = p.endSlats ?? 9;
  const slats: Record<string, ReturnType<typeof block>> = {};
  for (let i = 0; i < sideSlats; i++) {
    const pos = times(add(i, 0.5), times(2 / sideSlats, length));
    slats[`sideL${i}`] = block("steel", [add(x, 0), support, sub(neg(pos), SLAT / 2)], [outerX, height, add(neg(pos), SLAT / 2)], { weight: share(0.05) });
    slats[`sideR${i}`] = block("steel", [neg(outerX), support, sub(neg(pos), SLAT / 2)], [neg(x), height, add(neg(pos), SLAT / 2)], { weight: share(0.05) });
  }
  for (let i = 0; i < endSlats; i++) {
    const pos = times(add(i, 0.5), times(2 / endSlats, width));
    slats[`endF${i}`] = block("steel", [sub(pos, SLAT / 2), support, z], [add(pos, SLAT / 2), height, outerZ], { weight: share(0.05) });
    slats[`endB${i}`] = block("steel", [sub(pos, SLAT / 2), support, neg(outerZ)], [add(pos, SLAT / 2), height, neg(z)], { weight: share(0.05) });
  }
  return assemble({
    members: {
      body: {
        solids: {
          post: box("steel", [POST, height, POST], [0, 0, 0], {
            copies: {
              frontLeft: [postX, times(0.5, height), postZ],
              frontRight: [neg(postX), times(0.5, height), postZ],
              rearLeft: [postX, times(0.5, height), neg(postZ)],
              rearRight: [neg(postX), times(0.5, height), neg(postZ)],
            },
            weight: share(2),
            color: "#c9cdd2",
          }),
          support: block("steel", [neg(x), sub(support, DECK), neg(z)], [x, support, z], { weight: share(5) }),
          mattress: block("polyurethaneFoam", [neg(x), support, neg(z)], [x, add(support, thickness), z], { weight: share(18), color: "#d9cfae" }),
          railLeft: tube("steel", [BAR / 2, 0], length, [x, height, neg(z)], { turn: facing("+z"), weight: share(0.5) }),
          railRight: tube("steel", [BAR / 2, 0], length, [neg(x), height, neg(z)], { turn: facing("+z"), weight: share(0.5) }),
          ...slats,
        },
        sites: {
          top: pad([width, length], [0, add(support, thickness), 0], facing("+y"), {}, "top"),
          leftRailGrip: grip(length, BAR / 2, [add(x, 0.015), topRailY, 0], facing("+x")),
          rightRailGrip: grip(length, BAR / 2, [sub(neg(x), 0.015), topRailY, 0], facing("-x")),
          frontLeftGrip: ledge(0.2, DECK, [add(x, 0.015), gripY, sub(z, 0.1)], facing("-y", "+z")),
          frontRightGrip: ledge(0.2, DECK, [sub(neg(x), 0.015), gripY, sub(z, 0.1)], facing("-y", "+z")),
          rearLeftGrip: ledge(0.2, DECK, [add(x, 0.015), gripY, sub(0.1, z)], facing("-y", "-z")),
          rearRightGrip: ledge(0.2, DECK, [sub(neg(x), 0.015), gripY, sub(0.1, z)], facing("-y", "-z")),
        },
      },
    },
    pairs: [
      ["leftRailGrip", "rightRailGrip"],
      ["frontLeftGrip", "frontRightGrip"],
      ["rearLeftGrip", "rearRightGrip"],
    ],
    totalKg: p.mass ?? 25,
    ...(p.drawings === undefined ? {} : { drawings: p.drawings }),
  });
}

function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function times(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return times(-1, a); }
