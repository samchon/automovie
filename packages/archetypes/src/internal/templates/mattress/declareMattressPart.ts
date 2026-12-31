import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeMattress } from "../../../templates/furniture/AutoMovieArchetypeMattress";
import type { M } from "./M";
import { assemble } from "./assemble";
import { block } from "./block";
import { facing } from "./facing";
import { minus } from "./minus";
import { pad } from "./pad";
import { share } from "./share";
import { times } from "./times";

interface Params {
  readonly size?: "single" | "double";
  readonly width?: M;
  readonly length?: M;
  readonly thickness?: M;
  readonly footLift?: M;
  readonly mass?: number;
  readonly squeeze?: IAutoMoviePartLeaf["yields"];
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const FLAP = 0.4;

export function declareMattressPart(params: AutoMovieArchetypeMattress.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const width: M = p.width ?? (p.size === "double" ? 1.35 : 0.9);
  const length: M = p.length ?? 1.9;
  const thickness: M = p.thickness ?? 0.2;
  const x = times(0.5, width);
  const z = times(0.5, length);
  const crease = times(0.5 - FLAP, length);
  const baseWeight = share(1 - FLAP);
  const footWeight = share(FLAP);
  const bodySolids = {
    mattress: { ...block("polyurethaneFoam", [times(-1, x), 0, times(-1, z)], [x, thickness, crease], { weight: baseWeight, color: "#d9cfae" }), ...(p.squeeze === undefined ? {} : { yields: p.squeeze }) },
  };
  const baseSites = {
    top: pad([width, length], [0, thickness, 0], facing("+y"), {}, "top"),
    leftSide: pad([length, times(0.5, width)], [times(0.5, width), thickness, 0], facing("+y", "-z"), {}, "seat"),
    rightSide: pad([length, times(0.5, width)], [times(-0.5, width), thickness, 0], facing("+y", "+z"), {}, "seat"),
  };
  if (p.footLift === undefined) {
    return assemble({
      members: { body: { solids: bodySolids, sites: baseSites } },
      pairs: [["leftSide", "rightSide"]],
      totalKg: p.mass ?? 20,
      ...(p.drawings === undefined ? {} : { drawings: p.drawings }),
    });
  }
  const flap = times(FLAP, length);
  const rise = p.footLift;
  const rise2 = AutoMovieArchetypeMeasure.product([rise, rise]);
  const flap2 = AutoMovieArchetypeMeasure.product([flap, flap]);
  const run: M = AutoMovieArchetypeMeasure.sqrt(AutoMovieArchetypeMeasure.difference(flap2, rise2));
  const limit: M = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(rise, run));
  const hand = (side: 1 | -1) =>
    pad([0.1, 0.1], [times(side, minus(x, 0.25)), 0, minus(z, 0.05)], facing("-y", "-z"));
  return assemble({
    members: {
      body: { solids: bodySolids, sites: baseSites },
      foot: {
        joint: { type: "hinge", at: [0, thickness, crease], turn: facing("-x", "+z"), range: [0, limit] },
        solids: {
          mattress: { ...block("polyurethaneFoam", [times(-1, x), 0, crease], [x, thickness, z], { weight: footWeight, color: "#d9cfae" }), ...(p.squeeze === undefined ? {} : { yields: p.squeeze }) },
        },
        sites: { frontLeftGrip: hand(1), frontRightGrip: hand(-1) },
      },
    },
    pairs: [["leftSide", "rightSide"], ["frontLeftGrip", "frontRightGrip"]],
    totalKg: p.mass ?? 20,
    ...(p.drawings === undefined ? {} : { drawings: p.drawings }),
  });
}


