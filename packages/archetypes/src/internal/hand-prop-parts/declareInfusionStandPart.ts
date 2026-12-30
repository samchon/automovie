import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeInfusionStand as Stand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { roundGrip } from "../aid-parts/roundGrip";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference as less } from "../authored-measures/difference";
import { scaled as times } from "../authored-measures/scaled";
import { sum as plus } from "../authored-measures/sum";
import { INFUSION_STAND } from "../mobility-aid-geometry/INFUSION_STAND";
import { INFUSION_STAND_BANDS as bands } from "../mobility-aid-geometry/INFUSION_STAND_BANDS";
import { MOBILITY_AID_DRESSES } from "../mobility-aid-geometry/MOBILITY_AID_DRESSES";
import { infusionStandFits } from "../mobility-aid-geometry/infusionStandFits";
import { infusionStandMeasures } from "../mobility-aid-geometry/infusionStandMeasures";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const steel = { matter: "steel" } as const;
const finishes = MOBILITY_AID_DRESSES.infusionStand;

function each(use: string, name: string): IAutoMoviePartAssembly.ICourseRef {
  return { use, name, each: "copy" };
}

/** The first leg and hook face +Z. Each wheel rolls in its own swivelling fork. */
export function declareInfusionStandPart(params: Stand.IPartParams): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { diameter: bands.diameter.value, width: bands.width.value, mass: bands.mass.value },
    params,
    [params.build],
  );
  const stand = { ...INFUSION_STAND, ...params.build };
  const { outer, wheel, hook, lowest, highest } = stand;
  const height: Measure = params.height ?? times<string>(0.5, plus<string>(lowest, highest));
  const {
    hub, axle, swivel, arm, fork, yoke, wheelRadius, wheelHalf, legRadius,
    tube, bore, held, gripDrop, hookRadius, hookY, hookZ,
  } = infusionStandMeasures<string>(stand, size.width);
  const tubeRadius: Measure = times(0.5, size.diameter);
  const centre: Measure = plus(hub, times(0.5, outer));
  const along = OBJECT_TURNS.Y_TO_POS_X_ROLL;
  const forked = { ...steel, on: "castorSwivel" };
  // The maker weighed this base separately. A resized base weighs by its stock.
  const baseKg = params.width === undefined && params.kg === undefined &&
    params.build?.legs === undefined && params.build?.leg === undefined &&
    params.build?.castor === undefined && params.build?.wheel === undefined
    ? stand.base
    : undefined;
  const spoke = declareObjectPart({
    kg: baseKg === undefined && kg === undefined ? undefined : "allocated",
    pieces: dressPieces({
      leg: rodPiece(legRadius, axle, {
        ...steel, at: [0, hub, times(0.5, axle)], turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      castor: rodPiece(wheelRadius, wheel.width, {
        matter: "plastic", bore: fork, at: [0, wheelRadius, axle], turn: along, on: "castorRoll",
      }),
      castorYoke: rodPiece(fork, arm, {
        ...forked, at: [times(0.5, arm), yoke, swivel], turn: along,
      }),
      castorArm: rodBetween(fork, [arm, wheelRadius, axle], [arm, yoke, swivel], forked),
      castorPin: rodPiece(fork, plus(arm, wheelHalf), {
        ...forked, at: [times(0.5, less(arm, wheelHalf)), wheelRadius, axle], turn: along,
      }),
    }, finishes),
    moves: {
      castorSwivel: { type: "hinge", range: "endless", at: [0, yoke, swivel] },
      castorRoll: {
        type: "hinge", range: "endless", at: [0, wheelRadius, axle],
        turn: OBJECT_TURNS.Y_TO_POS_X, on: "castorSwivel",
      },
    },
    ports: {
      swivel: { on: "castorSwivel", at: [0, yoke, swivel] },
      axle: { on: "castorRoll", at: [0, wheelRadius, axle], turn: OBJECT_TURNS.Y_TO_POS_X },
    },
    bands: {
      castorRoad: {
        on: "castorRoll", radius: wheelRadius, interval: [times(-1, wheelHalf), wheelHalf], matter: "plastic",
      },
    },
  });
  const base = A.assemble({
    base: "hub",
    uses: {
      hub: A.use(A.frame({ base: placedPort({}) })),
      spoke: A.use(spoke, { course: { shape: { type: "circle" }, count: stand.legs } }),
    },
    joins: {},
    ports: {
      base: A.ref("hub", "base"),
      swivel: each("spoke", "swivel"),
      axle: each("spoke", "axle"),
    },
    controls: {
      castorSwivel: each("spoke", "castorSwivel"),
      castorRoll: each("spoke", "castorRoll"),
    },
    bands: { castorRoad: each("spoke", "castorRoad") },
    ...(baseKg === undefined ? {} : { totalKg: baseKg }),
  });
  const bagHook: IObjectPart.IPort = { at: [0, hookY, hookZ] };
  const wire = declareObjectPart({
    kg: kg === undefined ? undefined : "allocated",
    pieces: dressPieces({
      hookArm: rodPiece(hookRadius, hook.reach, {
        ...steel, at: [0, times(-1, hook.drop), times(0.5, hook.reach)], turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      hookTip: rodPiece(hookRadius, hook.drop, {
        ...steel, at: [0, times(-0.5, hook.drop), hook.reach],
      }),
    }, finishes),
    ports: { bagHook },
    sites: { bagHook: { ...steel, ...bagHook, surface: { type: "point" } } },
  });
  const crown = A.assemble({
    base: "top",
    uses: {
      top: A.use(A.frame({ base: placedPort({}) })),
      hanger: A.use(wire, { course: { shape: { type: "circle" }, count: stand.hooks, least: 0 } }),
    },
    joins: {},
    ports: { base: A.ref("top", "base"), bagHook: each("hanger", "bagHook") },
    sites: { bagHook: each("hanger", "bagHook") },
  });
  const hookMount: IObjectPart.IPort = { at: [0, height, 0], on: "extension" };
  const post = declareObjectPart({
    kg,
    pieces: dressPieces({
      outerTube: rodPiece(tubeRadius, outer, { ...steel, bore, at: [0, centre, 0] }),
      innerTube: rodPiece(bore, tube, {
        ...steel, at: [0, less(height, times(0.5, tube)), 0], on: "extension",
      }),
    }, finishes),
    moves: {
      extension: {
        type: "slide", range: [less(lowest, height), less(highest, height)], at: [0, height, 0],
      },
    },
    ports: { hook: hookMount },
    sites: {
      grip: roundGrip([0, centre, 0], "y-z", outer, tubeRadius, steel),
      tubeGrip: roundGrip([0, less(height, gripDrop), 0], "y-z", held, bore, { ...steel, on: "extension" }),
      hook: { ...steel, ...hookMount, surface: { type: "point" } },
      tip: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: { type: "point" } },
    },
    components: {
      feet: { part: base },
      hooks: { part: crown, ...hookMount },
    },
  });
  const units = { height: "m", diameter: "m", width: "m" } as const;
  const root = post.uses[post.base]!;
  return A.assemble({
    ...post,
    uses: {
      ...post.uses,
      [post.base]: A.use(root.part, {
        ...root,
        draw: {
          family: "infusionStand",
          units,
          limits: authoredLimits(units, {
            height: "The hooks stand above the floor.",
            diameter: "The outer tube has a diameter.",
            width: "The legs reach from the hub to the wheels.",
          }),
          constraints: infusionStandFits(stand, held),
        },
        bindings: { height, width: size.width, diameter: size.diameter },
      }),
    },
    controls: {
      ...post.controls,
      castorSwivel: each("feet", "castorSwivel"),
      castorRoll: each("feet", "castorRoll"),
    },
    sites: { ...post.sites, bagHook: each("hooks", "bagHook") },
    ports: {
      ...post.ports,
      swivel: each("feet", "swivel"),
      axle: each("feet", "axle"),
      bagHook: each("hooks", "bagHook"),
    },
    bands: { castorRoad: each("feet", "castorRoad") },
  });
}
