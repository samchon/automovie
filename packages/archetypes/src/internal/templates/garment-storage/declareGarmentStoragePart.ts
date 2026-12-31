import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../../templates/furniture/AutoMovieArchetypeGarmentStorage";
import type { M } from "./M";
import { assemble } from "./assemble";
import { facing } from "./facing";
import { grip } from "./grip";
import { pad } from "./pad";
import { rod } from "./rod";
import { share } from "./share";
import { tube } from "./tube";

interface Params {
  readonly kind?: "clothesHanger" | "garmentRack";
  readonly width?: M;
  readonly height?: M;
  readonly thickness?: M;
  readonly stock?: M;
  readonly shoulderStock?: M;
  readonly hookHeight?: M;
  readonly hookWire?: M;
  readonly hookRadius?: M;
  readonly depth?: M;
  readonly postDiameter?: M;
  readonly railDiameter?: M;
  readonly lowerRailHeight?: M;
  readonly mass?: number;
  readonly build?: unknown;
}
export function declareGarmentStoragePart(params: AutoMovieArchetypeGarmentStorage.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  if ((p.kind ?? "clothesHanger") === "clothesHanger") {
    const width: M = p.width ?? 0.44;
    const height: M = p.height ?? 0.23;
    const stock: M = p.stock ?? 0.012;
    const shoulderStock: M = p.shoulderStock ?? mul(1.7, stock);
    const hookHeight: M = p.hookHeight ?? 0.1;
    const hookWire: M = p.hookWire ?? 0.004;
    const hookRadius: M = p.hookRadius ?? 0.024;
    const half = mul(0.5, width);
    const barY = mul(0.5, stock);
    const wire = mul(0.5, hookWire);
    const joint = sub(height, hookHeight);
    const curl = sub(sub(height, hookRadius), wire);
    const drop = sub(joint, barY);
    const arm = (side: 1 | -1) =>
      rod("beech", [mul(0.5, shoulderStock), 0], [mul(side, mul(0.2, half)), sub(joint, mul(0.08, drop)), 0], [mul(side, half), barY, 0], { weight: share(0.01) });
    return assemble({
      members: {
        body: {
          solids: {
            trouserBar: tube("beech", [barY, 0], sub(width, mul(2, stock)), [neg(half), barY, 0], { turn: facing("+x"), weight: share(0.03) }),
            neck: rod("steel", [wire, 0], [0, joint, 0], [hookRadius, curl, 0], { weight: share(0.004) }),
            armLeft: arm(1),
            armRight: arm(-1),
          },
          sites: {
            hook: pad([hookWire, hookWire], [0, sub(add(curl, hookRadius), wire), 0], facing("-y")),
            trouserBar: grip(sub(width, mul(4, stock)), barY, [0, barY, 0], facing("+y", "+x")),
            leftShoulder: pad([mul(0.2, half), shoulderStock], [mul(0.8, half), sub(joint, mul(0.35, drop)), 0], facing("+y")),
            rightShoulder: pad([mul(0.2, half), shoulderStock], [mul(-0.8, half), sub(joint, mul(0.35, drop)), 0], facing("+y")),
          },
        },
      },
      pairs: [["leftShoulder", "rightShoulder"]],
      totalKg: p.mass ?? 0.13,
    });
  }
  const width: M = p.width ?? 1.2;
  const height: M = p.height ?? 1.6;
  const depth: M = p.depth ?? 0.5;
  const postRadius = mul(0.5, p.postDiameter ?? 0.032);
  const barRadius = mul(0.5, p.railDiameter ?? 0.025);
  const x = sub(mul(0.5, width), postRadius);
  const top = sub(height, postRadius);
  return assemble({
    members: {
      body: {
        solids: {
          post: tube("steel", [postRadius, 0], height, [0, 0, 0], {
            copies: { left: [x, 0, 0], right: [neg(x), 0, 0] },
            weight: share(1.2),
          }),
          foot: tube("steel", [postRadius, 0], depth, [0, 0, 0], {
            turn: facing("+z"),
            copies: { left: [x, postRadius, neg(mul(0.5, depth))], right: [neg(x), postRadius, neg(mul(0.5, depth))] },
            weight: share(0.5),
          }),
          rail: tube("steel", [barRadius, 0], mul(2, x), [neg(x), top, 0], { turn: facing("+x"), weight: share(0.8) }),
          lowerRail: tube("steel", [barRadius, 0], mul(2, x), [neg(x), p.lowerRailHeight ?? 0.15, 0], { turn: facing("+x"), weight: share(0.8) }),
        },
        sites: {
          rail: grip(sub(width, mul(2, p.postDiameter ?? 0.032)), barRadius, [0, top, 0], facing("+y", "+x")),
          leftPost: grip(sub(height, mul(2, p.postDiameter ?? 0.032)), postRadius, [x, mul(0.5, height), 0], facing("+z", "+y")),
          rightPost: grip(sub(height, mul(2, p.postDiameter ?? 0.032)), postRadius, [neg(x), mul(0.5, height), 0], facing("+z", "+y")),
        },
      },
    },
    pairs: [["leftPost", "rightPost"]],
    totalKg: p.mass ?? 5,
  });
}
function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
