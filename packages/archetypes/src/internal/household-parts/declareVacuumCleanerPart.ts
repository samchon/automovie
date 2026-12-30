import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { turnedPiece } from "../object-parts/turnedPiece";
import { VACUUM_CLEANER_COLORS } from "../vacuum-cleaner/VACUUM_CLEANER_COLORS";

type Measure = IObjectPart.Measure;

/**
 * Shells taken as a whole, kilograms per cubic metre: a head with its brush and motor, and a
 * canister with its filter. Both are estimates, and so is the bore of the wand by its radius.
 */
const SHELLS = { head: 350, canister: 250, bore: 0.9 } as const;

/** An upright cleaner on its floor head, whose wand leans back and carries canister and loop. */
export function declareVacuumCleanerPart(
  params: AutoMovieArchetypeVacuumCleaner.IPartParams,
  reference: typeof AutoMovieArchetypeVacuumCleaner.REFERENCE,
  stock: typeof AutoMovieArchetypeVacuumCleaner.BUILD,
): IAutoMoviePartAssembly {
  const form = { ...stock, ...params.build };
  const colors = { ...VACUUM_CLEANER_COLORS, ...params.colors };
  // How far the trigger goes changes nothing of the mass.
  const { size, kg } = ownSizes(reference, { ...params, triggerTravel: undefined }, [
    params.build,
  ]);
  const { headWidth, headDepth, headHeight, wheelWidth, wandLength, canisterHeight } = size;
  const { wandDiameter: thick, handleReach: reach, handleDiameter: bar } = size;
  const travel: Measure = params.triggerTravel ?? reference.triggerTravel;
  const wheel: Measure = scaled<string>(0.5, size.wheelDiameter);
  const wand: Measure = scaled<string>(0.5, thick);
  const canister: Measure = scaled<string>(0.5, size.canisterDiameter);
  const radius: Measure = scaled<string>(0.5, bar);
  const side: Measure = scaled<string>(0.5, headWidth);
  const inset: Measure = scaled<string>(form.bevel, headHeight);
  const neck: Measure = scaled<string>(scaled<never>(-1, form.neckBack), headDepth);
  const axis: Measure = sum<string>(headHeight, wand);
  const top: Measure = sum<string>(axis, wandLength);
  const crown: Measure = sum<string>(top, reach);
  const rear: Measure = difference<string>(neck, reach);
  const loop: Measure = difference<string>(neck, scaled<string>(0.5, reach));
  const wheelAt: Measure = sum<string>(side, scaled<string>(sum<never>(0.5, form.wheelGap), wheelWidth));
  const cheek: Measure = scaled<string>(form.cheek, thick);
  const knuckle: Measure = scaled<string>(form.knuckle, thick);
  const canisterFoot: Measure = sum<string>(headHeight, scaled<string>(form.canisterLift, thick));
  const mount: Measure = sum<string>(wand, scaled<string>(0.5, canister));
  const under: Measure = difference<string>(crown, radius);
  const triggerAt: Measure = difference<string>(neck, scaled<string>(form.triggerBack, reach));
  const triggerFoot: Measure = difference<string>(
    under,
    scaled<string>(sum<never>(1, form.triggerHeight), travel),
  );
  const housingFoot: Measure = difference<string>(under, scaled<string>(form.housingDrop, travel));
  const housingTop: Measure = difference<string>(crown, scaled<string>(0.5, radius));
  const narrow: Measure = difference<string>(headWidth, scaled<string>(2, inset));
  const shallow: Measure = difference<string>(headDepth, scaled<string>(2, inset));
  const on = "neckHinge";
  const body = { matter: "plastic", color: colors.body } as const;
  const dark = { matter: "plastic", color: colors.dark } as const;
  const metal = { color: colors.metal } as const;

  const sides: Record<string, IObjectPart.IPiece> = {};
  const bands: Record<string, IObjectPart.IBand> = {};
  for (const [name, sign] of [["Left", 1], ["Right", -1]] as const) {
    const middle: Measure = scaled<string>(sign, wheelAt);
    const station = (across: Measure, share: number) => ({
      y: scaled<string>(across, wheelWidth),
      radius: scaled<string>(share, wheel),
      bore: scaled<string>(form.wheelBore, wheel),
    });
    sides[`wheel${name}`] = turnedPiece(
      [
        station(-0.5, form.wheelEdge),
        station(difference<never>(form.wheelBevel, 0.5), 1),
        station(difference<never>(0.5, form.wheelBevel), 1),
        station(0.5, form.wheelEdge),
      ],
      {
        matter: "rubber",
        color: colors.dark,
        on: "wheelSpin",
        at: [middle, wheel, neck],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
    );
    bands[`${name.toLowerCase()}Wheel`] = {
      on: "wheelSpin",
      radius: wheel,
      interval: [
        difference<string>(middle, scaled<string>(0.5, wheelWidth)),
        sum<string>(middle, scaled<string>(0.5, wheelWidth)),
      ],
      matter: "rubber",
    };
    const root: Measure = scaled<string>(form.axleRoot, side);
    const end: Measure = sum<string>(side, scaled<string>(sum<never>(1, form.wheelGap), wheelWidth));
    sides[`axle${name}`] = rodPiece(scaled<string>(form.axle, wheel), difference<string>(end, root), {
      ...metal,
      matter: "steel",
      at: [scaled<string>(scaled<never>(0.5, sign), sum<string>(root, end)), wheel, neck],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
    sides[`neck${name}`] = boxPiece([cheek, thick, thick], {
      ...body,
      at: [scaled<string>(scaled<never>(0.5, sign), sum<string>(knuckle, cheek)), axis, neck],
    });
    sides[`triggerHousing${name}`] = boxPiece(
      [
        scaled<string>(form.housingWall, bar),
        difference<string>(housingTop, housingFoot),
        scaled<string>(form.housingLength, reach),
      ],
      {
        ...dark,
        on,
        at: [
          scaled<string>(scaled<never>(sign, sum<never>(sum<never>(scaled<never>(0.5, form.triggerWidth), form.triggerGap), scaled<never>(0.5, form.housingWall))), bar),
          scaled<string>(0.5, sum<string>(housingTop, housingFoot)),
          triggerAt,
        ],
      },
    );
  }
  const level = (height: Measure): IObjectPart.IPiece =>
    rodPiece(radius, sum<string>(reach, bar), {
      ...dark,
      on,
      at: [0, height, loop],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
  const upright = (z: Measure): IObjectPart.IPiece =>
    rodPiece(radius, reach, { ...dark, on, at: [0, sum<string>(top, scaled<string>(0.5, reach)), z] });

  return declareObjectPart({
    kg,
    pieces: {
      floorHead: {
        ...boxPiece([headWidth, headHeight, headDepth], {
          ...body,
          kgPerM3: SHELLS.head,
          at: [0, scaled<string>(0.5, headHeight), 0],
        }),
        // Its level top ends ahead of the wand, and the roof falls from there to the front.
        drawing: taperedDrawing([
          { y: scaled<string>(-0.5, headHeight), width: narrow, depth: shallow },
          { y: scaled<string>(difference<never>(form.bevel, 0.5), headHeight), width: headWidth, depth: headDepth },
          { y: 0, width: headWidth, depth: headDepth },
          {
            y: scaled<string>(0.5, headHeight),
            width: narrow,
            depth: difference<string>(scaled<string>(scaled<never>(0.5, sum<never>(1, form.roofFront)), headDepth), inset),
            z: difference<string>(
              scaled<string>(0.5, inset),
              scaled<string>(scaled<never>(0.25, difference<never>(1, form.roofFront)), headDepth),
            ),
          },
        ]),
      },
      ...sides,
      knuckle: rodPiece(wand, knuckle, {
        ...dark,
        on,
        at: [0, axis, neck],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      wand: rodPiece(wand, wandLength, {
        ...metal,
        matter: "aluminium",
        bore: scaled<string>(SHELLS.bore, wand),
        on,
        at: [0, sum<string>(axis, scaled<string>(0.5, wandLength)), neck],
      }),
      canister: turnedPiece(
        [
          { y: 0, radius: scaled<string>(form.canisterEdge, canister) },
          { y: scaled<string>(form.canisterBevel, canisterHeight), radius: canister },
          { y: scaled<string>(difference<never>(1, form.canisterBevel), canisterHeight), radius: canister },
          { y: canisterHeight, radius: scaled<string>(form.canisterEdge, canister) },
        ],
        {
          ...body,
          kgPerM3: SHELLS.canister,
          on,
          at: [0, canisterFoot, sum<string>(neck, sum<string>(wand, canister))],
        },
      ),
      canisterMount: boxPiece(
        [scaled<string>(form.mountWidth, thick), scaled<string>(form.mountHeight, canisterHeight), mount],
        {
          ...dark,
          on,
          at: [
            0,
            sum<string>(canisterFoot, scaled<string>(0.5, canisterHeight)),
            sum<string>(neck, scaled<string>(0.5, mount)),
          ],
        },
      ),
      loopFoot: level(top),
      loopTop: level(crown),
      loopFront: upright(neck),
      loopBack: upright(rear),
      trigger: boxPiece(
        [
          scaled<string>(form.triggerWidth, bar),
          scaled<string>(form.triggerHeight, travel),
          scaled<string>(form.triggerLength, reach),
        ],
        {
          matter: "plastic",
          color: colors.trigger,
          on: "powerTrigger",
          at: [0, sum<string>(triggerFoot, scaled<string>(scaled<never>(0.5, form.triggerHeight), travel)), triggerAt],
        },
      ),
    },
    moves: {
      wheelSpin: {
        type: "hinge",
        range: "endless",
        at: [0, wheel, neck],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      neckHinge: {
        type: "hinge",
        range: [0, form.lean],
        at: [0, axis, neck],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      powerTrigger: { type: "slide", range: [0, travel], at: [0, triggerFoot, triggerAt], on },
    },
    sites: {
      floorHead: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: narrow, depth: shallow },
        matter: "plastic",
      },
      grip: bodyGrip([0, crown, loop], "z+y", difference<string>(reach, bar), radius, {
        matter: "plastic",
        on,
      }),
      powerTriggerPush: {
        at: [0, triggerFoot, triggerAt],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: {
          type: "rectangle",
          width: scaled<string>(form.triggerLength, reach),
          depth: scaled<string>(form.triggerWidth, bar),
        },
        matter: "plastic",
        on: "powerTrigger",
      },
    },
    bands,
  });
}
