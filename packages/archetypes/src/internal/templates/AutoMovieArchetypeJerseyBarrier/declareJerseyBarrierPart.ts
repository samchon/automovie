import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeJerseyBarrier } from "../../../templates/architecture/AutoMovieArchetypeJerseyBarrier";
import { JERSEY_BARRIER_CONSTANTS } from "./JERSEY_BARRIER_CONSTANTS";
const { JERSEY_BARRIER_COLORS, JERSEY_BARRIER_REFERENCE, JERSEY_BARRIER_UNITS } = JERSEY_BARRIER_CONSTANTS;

type DrawDim = AutoMovieArchetypeJerseyBarrier.Dimension | "lowerRun" | "mass";
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const tan = AutoMovieArchetypeMeasure.tan;
const ratio = AutoMovieArchetypeMeasure.ratio;
const CURB_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

function levelRect(y: M, length: M, zMin: M, zMax: M) {
  const half: M = mul([0.5, length]);
  const neg: M = mul([-0.5, length]);
  return [
    { x: neg, y, z: zMin },
    { x: half, y, z: zMin },
    { x: half, y, z: zMax },
    { x: neg, y, z: zMax },
  ];
}

/** Declare a concrete Jersey barrier as a reusable part. */
export function declareJerseyBarrierPart(params: AutoMovieArchetypeJerseyBarrier.IPartParams = {}): IAutoMoviePartAssembly {
  const ref = JERSEY_BARRIER_REFERENCE;
  const color = params.colors?.block ?? JERSEY_BARRIER_COLORS.block;
  const length: M = params.length ?? ref.length;
  const height: M = params.height ?? ref.height;
  const width: M = params.width ?? ref.width;
  const top: M = params.top ?? ref.top;
  const curb: M = params.curb ?? ref.curb;
  const lowerFace: M = params.lowerFace ?? ref.lowerFace;
  const lowerAngle: M = params.lowerAngle ?? ref.lowerAngle;
  const massPerMetre: M = params.massPerMetre ?? ref.massPerMetre;

  const lowerRun: M = ratio(lowerFace, tan(lowerAngle));
  const mass: M = mul([length, massPerMetre]);
  const halfW: M = mul([0.5, width]);
  const kneeY: M = sum([curb, lowerFace]);
  const kneeMinZ: M = lowerRun;
  const kneeMaxZ: M = diff(width, lowerRun);
  const crownMinZ: M = diff(halfW, mul([0.5, top]));
  const crownMaxZ: M = sum([halfW, mul([0.5, top])]);

  const topSite = AutoMovieArchetypeContact.pad({
    width: length,
    depth: top,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, halfW], [0, 1, 0], [1, 0, 0]),
  });
  const edgeSite = AutoMovieArchetypeContact.edge({
    length,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, crownMaxZ], [0, 1, 0], [1, 0, 0]),
  });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ length, height, width, top, curb, lowerFace, lowerAngle, massPerMetre })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<DrawDim>[] = [
    { terms: { height: 1, curb: -1, lowerFace: -1 }, minimum: 0, open: "minimum", reason: "The barrier's upper faces rise from its lower ones." },
    { terms: { width: 1, lowerRun: -2 }, minimum: 0, open: "minimum", reason: "The barrier's lower faces end before they meet." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<DrawDim>({
      family: "jerseyBarrier",
      units: JERSEY_BARRIER_UNITS,
      fixed: numeric,
      laws: {
        lowerRun: AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity<DrawDim>("lowerFace"), AutoMovieArchetypeMeasure.tan(AutoMovieArchetypeMeasure.quantity<DrawDim>("lowerAngle"))),
        mass: AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.quantity<DrawDim>("massPerMetre"), AutoMovieArchetypeMeasure.quantity<DrawDim>("length")]),
      },
      limits: {
        lowerAngle: AutoMovieArchetypeDraw.limitAngle(0, 90, "The lower face rises from the ground and does not lean out."),
      },
      constraints,
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
            curb: { frame: AutoMovieArchetypeLocalFrame.turns([0, mul([0.5, curb]), halfW], []), accepts: "support" },
            lower: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "support" },
            upper: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "support" },
            top: { frame: topSite.frame, accepts: "support" },
            edge: { frame: edgeSite.frame, accepts: "support" },
          },
          { top: topSite, edge: edgeSite },
        ),
      ),
      curb: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: length, height: curb, depth: width }, material: "concrete", color, weight: { type: "allocated", share: 1 } },
          ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
          drawing: CURB_DRAWING,
        }),
      ),
      lower: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "loft", outer: [levelRect(curb, length, 0, width), levelRect(kneeY, length, kneeMinZ, kneeMaxZ)] }, material: "concrete", color, weight: { type: "allocated", share: 1 } },
          ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
        }),
      ),
      upper: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "loft", outer: [levelRect(kneeY, length, kneeMinZ, kneeMaxZ), levelRect(height, length, crownMinZ, crownMaxZ)] }, material: "concrete", color, weight: { type: "allocated", share: 1 } },
          ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
        }),
      ),
    },
    joins: {
      curb: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "curb"), AutoMovieArchetypePart.ref("curb", "origin")),
      lower: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "lower"), AutoMovieArchetypePart.ref("lower", "origin")),
      upper: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "upper"), AutoMovieArchetypePart.ref("upper", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("frame", "top"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    totalKg: mass,
  });
}
