import type { AutoMovieHumanSide } from "@automovie/interface";

import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/** A person gives way to a threat ahead: leans back from it, steps aside with both feet, or starts, ducks, leans and steps in a row. */
export function evadeCases(): readonly IStagedCase[] {
  return [
    setCase("evade-lean-back", {
      positions: [LEANS, BACK], contacts: stanceWay.into({ pose: { hips: {}, arms: LOOSE } }).on(null), balanced: [{ bodies: ["a"], from: "begin", to: null }], also: leaned("set/still"),
    }),
    dodge("evade-dodge", "right"), dodge("evade-dodge-turning", "right", { turn: 30 }), dodge("evade-dodge-left", "left"), dodge("evade-dodge-left-turning", "left", { turn: -30 }),
    ...(["left", "right"] as const).map((side) => dodge(`evade-dodge-guarded-${side}`, side, { guarded: true })),
    dodge("evade-startle-to-dodge", "right", { before: [
      { name: "startle", arrives: 0.2, hips: { y: -0.05, z: -0.06 }, chest: { z: 0 }, arms: LOOSE, hands: FACE }, { name: "eased", arrives: 0.4, hips: {}, arms: LOOSE },
      { name: "flinch", arrives: 0.2, hips: { y: -0.03, z: -0.04 }, chest: { z: 0 }, arms: LOOSE, hands: onSides({ fingers: FINGERS.fist, at: { out: 0.12, up: 0.2, ahead: 0.24, fingers: UPWARD, palm: INWARD } }) }, { name: "again", arrives: 0.4, hips: {}, arms: LOOSE },
      LEANS, BACK,
    ] }),
  ];
}

const LOOSE = [0, 5] as const;
const UPWARD = { x: 0, y: 1, z: 0.2 } as const;
const INWARD = { x: -1, y: 0, z: 0 } as const;

/** Both fists before the cheeks, and before the jaw in a guard. */
const FACE: setCase.IPosition["hands"] = onSides({ fingers: FINGERS.fist, at: { out: 0.09, up: 0.34, ahead: 0.16, fingers: UPWARD, palm: INWARD } });
const GUARD: setCase.IPosition["hands"] = onSides({ fingers: FINGERS.fist, at: { out: 0.11, up: 0.27, ahead: 0.3, fingers: UPWARD, palm: INWARD } });

/** The trunk leans back by 14 degrees over hips that go back a little. */
const LEANS: setCase.IPosition = { name: "leans", arrives: 0.25, hips: { y: -0.01, z: -0.06 }, chest: { z: -0.14 }, arms: LOOSE };
const BACK: setCase.IPosition = { name: "upright", arrives: 0.5, hips: {}, arms: LOOSE };

/** The head goes farther back than the hips. */
function leaned(since: string) {
  return [seen.moved("head", since, "set/leans", { most: -0.12 }, seen.AHEAD), seen.moved("hips", since, "set/leans", { least: -0.09, most: -0.03 }, seen.AHEAD)];
}

/** Both feet go 0.3 m to one side, one after the other. */
function dodge(name: string, side: AutoMovieHumanSide, { turn = 0, guarded = false, before = [] }: { readonly turn?: number; readonly guarded?: boolean; readonly before?: readonly setCase.IPosition[] } = {}): IStagedCase {
  const x: number = side === "left" ? METRES : -METRES;
  const hands = guarded ? GUARD : undefined;
  const way = stanceWay.into({
    left: { x, turn }, right: { x, turn }, first: side,
    pose: {
      hips: { x }, arms: LOOSE, ...(hands === undefined ? {} : { hands }),
      feet: turn === 0 ? [] : [{ frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: {}, facing: turn, spread: { distance: 0.04, angle: 8 } }],
    },
  });
  const first: string = before.at(-1)?.name ?? "still";
  return setCase(name, {
    positions: [...(guarded ? [{ name: "raises", arrives: 0.4, hips: {}, arms: LOOSE, hands: GUARD }] : []), ...before, ...way.positions], contacts: [...way.contacts, ...way.on(null)], balanced: way.balanced,
    also: [
      seen.moved("hips", `set/${first}`, "set/stance", { least: METRES - 0.05, most: METRES + 0.05 }, { x: Math.sign(x), y: 0, z: 0 }), ...SIDES.map((foot) => seen.moved(`${foot}Sole`, `set/${first}`, "set/stance", { least: METRES - 0.03, most: METRES + 0.03 })),
      ...(turn === 0 ? [] : [seen.turned("chest", { type: "world" }, "set/stance", { least: turn - 12, most: turn + 12 })]),
      // The fists stay before the chin all the way.
      ...(guarded ? SIDES.map((hand) => seen.apart(`${hand}Palm`, "chin", ["set/raises", "set/stance"], { most: 0.33 })) : []), ...(before.length === 0 ? [] : leaned("set/again")),
    ],
  });
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const METRES: number = 0.3;
