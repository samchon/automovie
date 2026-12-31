import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeClimbingHold } from "../../../templates/architecture/AutoMovieArchetypeClimbingHold";
import { CLIMBING_HOLD_CONSTANTS } from "./CLIMBING_HOLD_CONSTANTS";
const { CLIMBING_HOLD_COLOR, CLIMBING_HOLD_REFERENCE, CLIMBING_HOLD_UNITS } = CLIMBING_HOLD_CONSTANTS;

type Dimension = AutoMovieArchetypeClimbingHold.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const HOLD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.12 });

/** Declare a wall-mounted climbing ledge as a reusable part. */
export function declareClimbingHoldPart(params: AutoMovieArchetypeClimbingHold.IPartParams = {}): IAutoMoviePartAssembly {
  const ref = CLIMBING_HOLD_REFERENCE;
  const width: M = params.width ?? ref.width;
  const rise: M = params.rise ?? ref.rise;
  const depth: M = params.depth ?? ref.depth;
  const mass: M = params.mass ?? ref.mass;
  const color = params.color ?? CLIMBING_HOLD_COLOR;
  const halfRise: M = mul([0.5, rise]);
  const halfDepth: M = mul([0.5, depth]);
  const gripSite = AutoMovieArchetypeContact.edge({
    length: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, rise, depth], [0, 0, 1], [1, 0, 0]),
  });
  const toeSite = AutoMovieArchetypeContact.pad({
    width,
    depth,
    frame: AutoMovieArchetypeLocalFrame.facing([0, rise, halfDepth], [0, 1, 0], [1, 0, 0]),
  });
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, rise, depth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "climbingHold",
      units: CLIMBING_HOLD_UNITS,
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Climbing hold width"),
        rise: AutoMovieArchetypeDraw.limitPositive("m", "Climbing hold rise"),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Climbing hold depth"),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Climbing hold mass"),
      },
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
            ledge: { frame: AutoMovieArchetypeLocalFrame.turns([0, halfRise, halfDepth], []), accepts: "support" },
            grip: { frame: gripSite.frame, accepts: "support" },
            toe: { frame: toeSite.frame, accepts: "support" },
          },
          { grip: gripSite, toe: toeSite },
        ),
      ),
      ledge: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width, height: rise, depth }, material: "composite", color, weight: { type: "allocated", share: 1 } },
          ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
          drawing: HOLD_DRAWING,
        }),
      ),
    },
    joins: {
      ledge: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "ledge"), AutoMovieArchetypePart.ref("ledge", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      toe: AutoMovieArchetypePart.ref("frame", "toe"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      toe: AutoMovieArchetypePart.ref("frame", "toe"),
    },
    totalKg: mass,
  });
}
