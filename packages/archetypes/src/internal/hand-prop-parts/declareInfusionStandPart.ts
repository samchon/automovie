import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeInfusionStand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { INFUSION_STAND } from "../mobility-aid-geometry/INFUSION_STAND";
import { INFUSION_STAND_BANDS } from "../mobility-aid-geometry/INFUSION_STAND_BANDS";
import { MOBILITY_AID_DRESSES } from "../mobility-aid-geometry/MOBILITY_AID_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { composedTurn } from "../part-templates/composedTurn";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/**
 * Densities of the cast legs and of the tubes, kg/m³. With them the published stand has the
 * masses that its maker states of its base and of the whole.
 */
const DENSITIES = { leg: 6658, tube: 2657 } as const;

/**
 * An infusion stand whose first leg points to `+Z`. Its castors swivel and roll, and the inner
 * tube slides between its lowest and highest height with the hooks on it.
 */
export function declareInfusionStandPart(
  params: AutoMovieArchetypeInfusionStand.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      diameter: publishedSize(INFUSION_STAND_BANDS.diameter),
      width: publishedSize(INFUSION_STAND_BANDS.width),
      mass: publishedSize(INFUSION_STAND_BANDS.mass),
    },
    params,
    [params.build],
  );
  const stand = { ...INFUSION_STAND, ...params.build };
  const { castor, leg, outer, inner, wheel, hook, lowest, highest } = stand;
  const legs: number = builtCount(stand.legs, 1);
  const hooks: number = builtCount(stand.hooks, 0);
  // The inner tube keeps its length, so the height changes no mass.
  const height: Measure = params.height ?? publishedSize(INFUSION_STAND_BANDS.height);
  // The legs run over the castors.
  const hub: number = castor + wheel.gap + leg / 2;
  const fork: number = wheel.fork / 2;
  const arm: number = (wheel.width + wheel.gap) / 2;
  const yokeY: number = castor + wheel.gap / 2;
  const axle: Measure = times(0.5, less(size.width, castor));
  const swivel: Measure = less(axle, wheel.trail);
  const tubeRadius: Measure = times(0.5, size.diameter);
  const steel = { matter: "steel" } as const;
  const pieces: Record<string, IObjectPart.IPiece> = {
    outerTube: rodPiece(tubeRadius, outer, {
      ...steel,
      kgPerM3: DENSITIES.tube,
      bore: inner / 2,
      at: [0, hub + outer / 2, 0],
    }),
    innerTube: rodPiece(inner / 2, lowest - hub, {
      ...steel,
      kgPerM3: DENSITIES.tube,
      at: [0, less(height, (lowest - hub) / 2), 0],
      on: "extension",
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {
    extension: {
      type: "slide",
      range: [less(lowest, height), less(highest, height)],
      at: [0, height, 0],
    },
  };
  const bands: Record<string, IObjectPart.IBand> = {};
  const held: number = lowest - hub - outer - hook.drop;
  const sites: Record<string, IObjectPart.ISite> = {
    grip: bodyGrip([0, hub + outer / 2, 0], "y-z", outer, tubeRadius, steel),
    // What stands out of the outer tube under the hooks at the lowest height.
    tubeGrip: {
      ...bodyGrip([0, less(height, hook.drop + held / 2), 0], "y-z", held, inner / 2, steel),
      on: "extension",
    },
    hook: { ...steel, at: [0, height, 0], surface: { type: "point" }, on: "extension" },
    tip: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: { type: "point" } },
  };

  for (let index: number = 0; index < legs; ++index) {
    const { place, turned } = aroundUp(index, legs);
    const [turning, rolling] = [`castorSwivel${index}`, `castorRoll${index}`];
    const forked = { ...steel, on: turning } as const;
    const along: IObjectPart.Turn = turned(OBJECT_TURNS.Y_TO_POS_X_ROLL);
    pieces[`leg${index}`] = rodPiece(leg / 2, axle, {
      ...steel,
      kgPerM3: DENSITIES.leg,
      at: place(0, hub, times(0.5, axle)),
      turn: turned(OBJECT_TURNS.Y_TO_POS_Z),
    });
    pieces[`castor${index}`] = rodPiece(castor / 2, wheel.width, {
      matter: "plastic",
      bore: fork,
      at: place(0, castor / 2, axle),
      turn: along,
      on: rolling,
    });
    pieces[`castorYoke${index}`] = rodPiece(fork, arm, {
      ...forked,
      at: place(arm / 2, yokeY, swivel),
      turn: along,
    });
    pieces[`castorArm${index}`] = rodBetween(
      fork,
      place(arm, castor / 2, axle),
      place(arm, yokeY, swivel),
      forked,
    );
    pieces[`castorPin${index}`] = rodPiece(fork, arm + wheel.width / 2, {
      ...forked,
      at: place((arm - wheel.width / 2) / 2, castor / 2, axle),
      turn: along,
    });
    moves[turning] = { type: "hinge", range: "endless", at: place(0, yokeY, swivel) };
    moves[rolling] = {
      type: "hinge",
      range: "endless",
      at: place(0, castor / 2, axle),
      turn: turned(OBJECT_TURNS.Y_TO_POS_X),
      on: turning,
    };
    bands[`castorRoad${index}`] = {
      on: rolling,
      radius: castor / 2,
      interval: [-wheel.width / 2, wheel.width / 2],
      matter: "plastic",
    };
  }
  for (let index: number = 0; index < hooks; ++index) {
    const { place, turned } = aroundUp(index, hooks);
    const bent = { ...steel, on: "extension" } as const;
    pieces[`hookArm${index}`] = rodPiece(hook.wire / 2, hook.reach, {
      ...bent,
      at: place(0, less(height, hook.drop), hook.reach / 2),
      turn: turned(OBJECT_TURNS.Y_TO_POS_Z),
    });
    pieces[`hookTip${index}`] = rodPiece(hook.wire / 2, hook.drop, {
      ...bent,
      at: place(0, less(height, hook.drop / 2), hook.reach),
    });
    // In the corner of the bent wire, on top of its arm.
    sites[`bagHook${index}`] = {
      ...bent,
      at: place(0, less(height, hook.drop - hook.wire / 2), hook.reach - hook.wire / 2),
      turn: turned(OBJECT_TURNS.IDENTITY),
      surface: { type: "point" },
    };
  }
  return declareObjectPart({
    counts: {
      legs: { count: stand.legs, least: 1, reason: "The stand rests on its legs." },
      hooks: { count: stand.hooks, least: 0, reason: "The pole can stand without hooks." },
    },
    kg,
    pieces: dressPieces(
      pieces,
      // Each leg, castor and hook has a number after the name that its row knows.
      MOBILITY_AID_DRESSES.infusionStand.map(([name, dress]) => [
        new RegExp(name.source.replace("$", "\\d*$")),
        dress,
      ]),
    ),
    moves,
    sites,
    bands,
  });
}

/** One of several places evenly round the upright axis, the first at `+Z`, the next toward `+X`. */
function aroundUp(index: number, count: number): {
  readonly place: (x: Measure, y: Measure, z: Measure) => IObjectPart.Point;
  readonly turned: (own: IObjectPart.Turn) => IObjectPart.Turn;
} {
  const degrees: number = (360 * index) / count;
  const [s, c]: readonly [Measure, Measure] = [sine(degrees), cosine(degrees)];
  const yaw: IObjectPart.Turn = tilted("y", degrees);
  return {
    place: (x, y, z) => [
      plus(times(c, x), times(s, z)),
      y,
      less(times(c, z), times(s, x)),
    ],
    turned: (own) => composedTurn(yaw, own),
  };
}
