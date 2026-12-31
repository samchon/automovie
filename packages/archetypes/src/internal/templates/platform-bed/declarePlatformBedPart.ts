import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypePlatformBed } from "../../../templates/furniture/AutoMovieArchetypePlatformBed";
// box is intentionally not needed by the declaration builder.
import type { M } from "./M";
import { assemble } from "./assemble";
import { block } from "./block";
import { facing } from "./facing";
import { grip } from "./grip";
import { ledge } from "./ledge";
import { pad } from "./pad";
import { share } from "./share";
import { tube } from "./tube";

interface Params {
  readonly kind?: "single" | "double";
  readonly width?: M;
  readonly length?: M;
  readonly height?: M;
  readonly thickness?: M;
  readonly footHeight?: M;
  readonly mass?: number;
  readonly squeeze?: IAutoMoviePartLeaf["yields"];
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const INCH = 0.0254;
const BUILD = {
  headboardRise: 0.4, headboardThickness: 0.04, footRadius: 0.03, footInset: 0.07,
  gripInset: 0.17, sideBoard: 0.03, sideBoardDrop: 0.04, handRoom: 0.05, leastBase: 0.05,
};

export function declarePlatformBedPart(params: AutoMovieArchetypePlatformBed.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const kind = p.kind ?? "single";
  const single = kind === "single";
  const width: M = p.width ?? (single ? 0.9 : 1.35);
  const length: M = p.length ?? 1.9;
  const height: M = p.height ?? 27 * INCH;
  const thickness: M = p.thickness ?? 0.2;
  const x = mul(0.5, width);
  const z = mul(0.5, length);
  const rear = neg(z);
  const support = sub(height, thickness);
  const raised = p.footHeight !== undefined;
  const underside = raised ? add(p.footHeight!, BUILD.sideBoardDrop) : 0;
  const solids: Record<string, ReturnType<typeof block>> = {
    mattress: { ...block("polyurethaneFoam", [neg(x), support, rear], [x, height, z], { weight: share(10), color: "#d9cfae" }), ...(p.squeeze === undefined ? {} : { yields: p.squeeze }) },
    base: block("pine", [neg(x), underside, rear], [x, support, z], { weight: share(24), color: "#8a6a4a" }),
    headboard: block("pine", [neg(x), 0, sub(rear, BUILD.headboardThickness)], [x, add(height, BUILD.headboardRise), rear], { weight: share(6), color: "#8a6a4a" }),
  };
  const sites: Record<string, ReturnType<typeof pad> | ReturnType<typeof grip> | ReturnType<typeof ledge>> = {
    top: pad([width, length], [0, height, 0], facing("+y"), {}, "top"),
    leftSide: pad([length, mul(0.5, width)], [x, height, 0], facing("+y", "-z"), {}, "seat"),
    rightSide: pad([length, mul(0.5, width)], [neg(x), height, 0], facing("+y", "+z"), {}, "seat"),
  };
  if (raised) {
    solids.boardLeft = block("pine", [sub(x, BUILD.sideBoard), p.footHeight!, rear], [x, underside, z], { weight: share(1.2), color: "#8a6a4a" });
    solids.boardRight = block("pine", [neg(x), p.footHeight!, rear], [add(neg(x), BUILD.sideBoard), underside, z], { weight: share(1.2), color: "#8a6a4a" });
    const foot = tube("pine", [BUILD.footRadius, 0], underside, [0, 0, 0], {
      copies: corners(sub(x, BUILD.footInset), sub(z, BUILD.footInset), 0),
      weight: share(0.3),
      color: "#8a6a4a",
    });
    solids.foot = foot;
    const gripX = sub(x, mul(0.5, BUILD.sideBoard));
    const gripY = add(p.footHeight!, mul(0.5, BUILD.sideBoard));
    const gripZ = sub(z, BUILD.gripInset);
    sites.frontLeftGrip = ledge(mul(2, BUILD.gripInset), BUILD.sideBoard, [gripX, gripY, gripZ], facing("-y", "+z"));
    sites.frontRightGrip = ledge(mul(2, BUILD.gripInset), BUILD.sideBoard, [neg(gripX), gripY, gripZ], facing("-y", "+z"));
    sites.rearLeftGrip = ledge(mul(2, BUILD.gripInset), BUILD.sideBoard, [gripX, gripY, neg(gripZ)], facing("-y", "-z"));
    sites.rearRightGrip = ledge(mul(2, BUILD.gripInset), BUILD.sideBoard, [neg(gripX), gripY, neg(gripZ)], facing("-y", "-z"));
  }
  return assemble({
    members: { body: { solids, sites } },
    pairs: [["leftSide", "rightSide"], ...(raised ? [["frontLeftGrip", "frontRightGrip"] as const, ["rearLeftGrip", "rearRightGrip"] as const] : [])],
    totalKg: p.mass ?? (single ? 40 : 60),
    ...(p.drawings === undefined ? {} : { drawings: p.drawings }),
  });
}

function corners(x: M, z: M, y: M) {
  return {
    frontLeft: [x, y, z] as const, frontRight: [neg(x), y, z] as const,
    rearLeft: [x, y, neg(z)] as const, rearRight: [neg(x), y, neg(z)] as const,
  };
}
function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
