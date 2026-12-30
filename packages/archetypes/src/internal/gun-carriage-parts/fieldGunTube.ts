import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MEASURE } from "../authored-measures/MEASURE";
import { BORE_CONE } from "../firearm-geometry/BORE_CONE";
import { FIELD_GUN_FORMS } from "../firearm-geometry/FIELD_GUN_FORMS";
import { drawGunTube } from "../firearm-geometry/drawGunTube";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine, over } = MEASURE;

/**
 * Density of a bronze tube in this outline, kilograms per cubic metre: what the read 884 lb of
 * the 6-pdr leaves, because the plain breech is stouter than the casting.
 */
const CAST: number = 6000;

/**
 * A field gun's tube about its trunnions' axis, its muzzle toward `+Z`.
 *
 * The bore runs its own length into the breech, and the vent leans to the rear.
 *
 * @param kg Its mass, kilograms; by its matter when absent.
 * @param preponderance What the breech bears on a support at the rear of the base ring while the
 *   tube hangs on its trunnions, kilograms. Absent, the masses of its pieces alone balance it.
 */
export function fieldGunTube(
  tube: Readonly<AutoMovieArchetypeCannon.IFieldGunTube>,
  size: Readonly<Record<"length" | "bore", Measure>> & { readonly cascabel: number },
  color: string,
  kg: number | undefined,
  preponderance: number | undefined,
): IAutoMoviePartAssembly {
  const bronze = { matter: "iron", kgPerM3: CAST, color } as const;
  const front: number = tube.trunnionToFace;
  const ring: Measure = less(tube.baseRing, front);
  const breech: Measure = times(0.5, tube.breech);
  const swell: Measure = times(0.5, tube.swell);
  const bore: Measure = times(0.5, size.bore);
  const pin: Measure = times(0.5, tube.trunnion);
  const plug: Measure = less(tube.baseRing, tube.boreLength);
  const trunnions: Measure = over(ring, tube.baseRing);
  const end: Measure = less(size.length, tube.baseRing);
  /** Where the vent enters the bore, a quarter of its width ahead of its bottom. */
  const entry: Measure = plus(less(front, tube.boreLength), times(0.25, size.bore));
  const wall: Measure = less(breech, bore);
  const orifice: IObjectPart.ISite = {
    at: [
      0,
      breech,
      less(entry, times(wall, over(cosine(tube.vent), sine(tube.vent)))),
    ],
    turn: tilted("x", less(tube.vent, 90)),
    surface: { type: "point" },
  };
  /** From inside the breech to the trunnion's end. */
  const reach: Measure = less(plus(times(0.5, tube.rimbases), tube.trunnionLength), less(breech, pin));
  const part: IAutoMoviePartAssembly = declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: {
      breech: turnedPiece(
        [
          { y: 0, radius: breech },
          { y: plug, radius: breech },
          { y: plus(plug, times(BORE_CONE, size.bore)), radius: breech, bore },
          { y: ring, radius: breech, bore },
        ],
        {
          ...bronze,
          at: [0, 0, times(-1, ring)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          drawing: drawGunTube<string>({
            span: [0, trunnions],
            length: ring,
            breech,
            muzzle: breech,
            bore,
            bottom: plug,
          }),
        },
      ),
      chase: turnedPiece(
        [
          { y: 0, radius: breech, bore },
          { y: front, radius: swell, bore },
        ],
        {
          ...bronze,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          drawing: drawGunTube<string>({
            span: [trunnions, 1],
            length: front,
            breech,
            muzzle: swell,
            bore,
          }),
        },
      ),
      cascabel: rodPiece(times(size.cascabel, breech), end, {
        ...bronze,
        at: [0, 0, less(times(-1, ring), times(0.5, end))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        drawing: FIELD_GUN_FORMS.cascabel,
      }),
      ...Object.fromEntries(
        ([["trunnion-left", 1], ["trunnion-right", -1]] as const).map(([name, side]) => [
          name,
          rodPiece(pin, reach, {
            ...bronze,
            at: [times(side, plus(less(breech, pin), times(0.5, reach))), 0, 0],
            turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          }),
        ]),
      ),
    },
    sites: {
      mouth: {
        at: [0, 0, front],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: bore },
        depth: tube.boreLength,
      },
      vent: { ...orifice, depth: { operator: "/", left: wall, right: sine(tube.vent) } },
      primer: orifice,
    },
    ports: { along: { turn: OBJECT_TURNS.Y_TO_POS_Z } },
  });
  if (kg === undefined || preponderance === undefined) return part;
  return {
    ...part,
    // The breech bears so much at the ring's rear while the whole hangs on the trunnions.
    balance: {
      at: part.ports!["along"]!,
      offset: over(times(times(-1, preponderance), ring), kg),
      against: ["breech", "cascabel"],
    },
  };
}
