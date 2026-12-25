import type { AutoMovieBodySide } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { handAt } from "./handAt";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

/** A person gives way to a threat ahead: leans back from it, steps aside with both feet, or starts, ducks, leans and steps in a row. */
export function evadeCases(): readonly IStagedCase[] {
  return [
    setCase("evade-lean-back", {
      positions: [LEANS, BACK], contacts: stanceWay.into({ pose: { hips: {}, arms: HANGING } }).on(null), balanced: ALWAYS, also: leaned("set/still"),
    }),
    dodge("evade-dodge", "right"), dodge("evade-dodge-turning", "right", { turn: 30 }), dodge("evade-dodge-left", "left"), dodge("evade-dodge-left-turning", "left", { turn: -30 }),
    ...SIDES.map((side) => dodge(`evade-dodge-guarded-${side}`, side, { guarded: true })),
    dodge("evade-startle-to-dodge", "right", { before: [
      { name: "startle", arrives: 0.2, hips: limbs.legs({ y: -0.054, z: -0.065 }), chest: { z: 0 }, arms: HANGING, hands: FACE }, { name: "eased", arrives: 0.4, hips: {}, arms: HANGING },
      { name: "flinch", arrives: 0.2, hips: limbs.legs({ y: -0.032, z: -0.043 }), chest: { z: 0 }, arms: HANGING, hands: onSides({ fingers: FINGERS.fist, at: { ...limbs.reach(0.207, 0.345, 0.414), fingers: UPWARD, palm: handAt.INWARD } }) }, { name: "again", arrives: 0.4, hips: {}, arms: HANGING },
      LEANS, BACK,
    ] }),
  ];
}

const UPWARD = { x: 0, y: 1, z: 0.2 } as const;

/** Both fists before the cheeks, and before the jaw in a guard. */
const FACE: setCase.IPosition["hands"] = onSides({ fingers: FINGERS.fist, at: { ...limbs.reach(0.155, 0.586, 0.276), fingers: UPWARD, palm: handAt.INWARD } });
const GUARD: setCase.IPosition["hands"] = onSides({ fingers: FINGERS.fist, at: { ...limbs.reach(0.19, 0.466, 0.517), fingers: UPWARD, palm: handAt.INWARD } });

/** The trunk leans back by 14 degrees over hips that go back a little. */
const LEANS: setCase.IPosition = { name: "leans", arrives: 0.25, hips: limbs.legs({ y: -0.011, z: -0.065 }), chest: limbs.legs({ z: -0.151 }), arms: HANGING };
const BACK: setCase.IPosition = { name: "upright", arrives: 0.5, hips: {}, arms: HANGING };

/** The head goes farther back than the hips. */
function leaned(since: string) {
  return [seen.moved("head", since, "set/leans", { most: limbs.leg(-0.13) }, AXES.ahead), seen.moved("hips", since, "set/leans", { least: limbs.leg(-0.096), most: limbs.leg(-0.033) }, AXES.ahead)];
}

/** Both feet go a third of a leg to one side, one after the other. */
function dodge(name: string, side: AutoMovieBodySide, { turn = 0, guarded = false, before = [] }: { readonly turn?: number; readonly guarded?: boolean; readonly before?: readonly setCase.IPosition[] } = {}): IStagedCase {
  const x: number = FAR * outOf(side);
  const hands = guarded ? GUARD : undefined;
  const way = stanceWay.into({
    by: limbs.legOf("a"), left: { x, turn }, right: { x, turn }, first: side,
    pose: {
      hips: limbs.legs({ x }), arms: HANGING, ...(hands === undefined ? {} : { hands }),
      feet: turn === 0 ? [] : [{ frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: {}, facing: turn, spread: { distance: 0.04, angle: 8 } }],
    },
  });
  const first: string = before.at(-1)?.name ?? "still";
  return setCase(name, {
    positions: [...(guarded ? [{ name: "raises", arrives: 0.4, hips: {}, arms: HANGING, hands: GUARD }] : []), ...before, ...way.positions], contacts: [...way.contacts, ...way.on(null)], balanced: way.balanced,
    also: [
      seen.moved("hips", `set/${first}`, "set/stance", { least: limbs.leg(FAR - 0.053), most: limbs.leg(FAR + 0.053) }, { x: Math.sign(x), y: 0, z: 0 }), ...SIDES.map((foot) => seen.moved(`${foot}Sole`, `set/${first}`, "set/stance", { least: limbs.leg(FAR - 0.032), most: limbs.leg(FAR + 0.032) })),
      ...(turn === 0 ? [] : [seen.turned("chest", { type: "world" }, "set/stance", { least: turn - 12, most: turn + 12 })]),
      // The fists stay before the chin all the way.
      ...(guarded ? SIDES.map((hand) => seen.apart(`${hand}Palm`, "chin", ["set/raises", "set/stance"], { most: limbs.arm(0.568) })) : []), ...(before.length === 0 ? [] : leaned("set/again")),
    ],
  });
}

const FAR: number = 0.323;
