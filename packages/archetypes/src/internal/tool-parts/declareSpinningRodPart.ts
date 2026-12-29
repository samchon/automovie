import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { builtCount } from "../authored-measures/builtCount";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SPINNING_ROD_BUILD } from "../handheld-accessories/SPINNING_ROD_BUILD";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bendingRod } from "../object-parts/bendingRod";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Rings the line runs through where the author states none, the last at the tip. */
const GUIDES: number = 6;

/** A spinning rod on its butt with its reel toward `-Z`, the crank on the reel's `-X` side. */
export function declareSpinningRodPart(
  params: AutoMovieArchetypeSpinningRod.IPartParams,
  reference: typeof AutoMovieArchetypeSpinningRod.REFERENCE,
): IAutoMoviePartAssembly {
  const { length, mass, gripDiameter, crank } = reference;
  const { spool: _spool, ...build } = SPINNING_ROD_BUILD;
  const { size, kg } = ownSizes({ ...build, length, mass, gripDiameter, crank }, params, [
    params.spool,
    params.guides,
    params.handle,
  ]);
  const spoolDiameter: number = params.spool ?? SPINNING_ROD_BUILD.spool;
  const spool: number = 0.5 * spoolDiameter;
  const { gripLength, reelDrop, reelHeight, spoolLength } = size;
  const blank: Measure = scaled<string>(0.5, size.blankDiameter);
  const rod: Measure = scaled<string>(0.5, size.reelRod);
  const wire: Measure = scaled<string>(0.5, size.rotorWire);
  const middle: Measure = sum<string>(gripLength, size.reelRise);
  const back: Measure = scaled<string>(-1, reelDrop);
  const base: Measure = sum<string>(middle, scaled<string>(0.5, reelHeight));
  const top: Measure = sum<string>(base, spoolLength);
  const aluminium = { matter: "aluminium" } as const;
  const spooled: IObjectPart.Point = [0, sum<string>(base, scaled<string>(0.5, spoolLength)), back];
  const upper = strung(params, size, top, [0, top, sum<string>(back, spool)]);
  const handling = crankOf(size, middle, back, rod);
  const held: IObjectPart.Point = [0, scaled<string>(0.5, gripLength), 0];
  const radius: Measure = scaled<string>(0.5, size.gripDiameter);
  const cork = { matter: "wood", kgPerM3: MATERIAL_DENSITIES.cork } as const;
  const handle = fitHandle(
    params.handle,
    { at: [0, gripLength, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    {
      pieces: { handle: rodPiece(radius, gripLength, { ...cork, at: held }) },
      sites: { grip: bodyGrip(held, "y-z", gripLength, radius, { matter: "wood" }) },
    },
  );
  const stem: Measure = difference<string>(
    difference<string>(reelDrop, scaled<string>(0.5, size.reelDepth)),
    blank,
  );
  return declareObjectPart({
    counts: {
      guides: { count: params.guides ?? GUIDES, least: 1, reason: "The line passes through a guide at the tip." },
    },
    kg,
    pieces: {
      reel: boxPiece([size.reelWidth, reelHeight, size.reelDepth], {
        ...aluminium,
        at: [0, middle, back],
        bevel: scaled<string>(0.15, size.reelWidth),
      }),
      stem: rodPiece(rod, stem, {
        ...aluminium,
        at: [0, middle, scaled<string>(-1, sum<string>(blank, scaled<string>(0.5, stem)))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      spool: rodPiece(spool, spoolLength, { ...aluminium, at: spooled }),
      rotor: rodPiece(wire, spoolLength, {
        matter: "steel",
        on: "rotor",
        at: [sum<string>(wire, spool), spooled[1], back],
      }),
      ...handling.pieces,
      ...upper.pieces,
      ...handle.pieces,
    },
    components: handle.components,
    moves: {
      ...handling.moves,
      rotor: { type: "hinge", range: "endless", at: spooled, drive: "follower" },
      ...upper.moves,
    },
    sites: { ...handling.sites, ...upper.sites, ...handle.sites },
    rig: {
      couplings: [
        {
          type: "sum",
          id: "rotorGear",
          terms: [
            { coordinate: { of: "rotor" }, factor: 1 },
            // One turn of the crank lays the retrieved line round the spool.
            {
              coordinate: { of: "crank" },
              factor: -(params.retrieve ?? reference.retrieve) / (Math.PI * spoolDiameter),
            },
          ],
          range: { least: 0, most: 0 },
        },
        ...upper.couplings,
      ],
    },
  });
}

type Sizes = Readonly<
  Record<
    Exclude<AutoMovieArchetypeSpinningRod.BuildDimension, "spool"> | "length" | "crank",
    Measure
  >
>;

/** The axle, the arm and the knob that the other hand turns, at rest straight down. */
function crankOf(
  { crank, handleReach, knobLength, knobDiameter }: Sizes,
  y: Measure,
  z: Measure,
  rod: Measure,
): Required<Pick<IObjectPart, "pieces" | "moves" | "sites">> {
  const side: Measure = difference<string>(knobLength, handleReach);
  const low: Measure = difference<string>(y, crank);
  const grip: IObjectPart.Point = [difference<string>(side, scaled<string>(0.5, knobLength)), low, z];
  const knob: Measure = scaled<string>(0.5, knobDiameter);
  return {
    pieces: {
      axle: rodPiece(rod, scaled<string>(-1, side), {
        matter: "steel",
        at: [scaled<string>(0.5, side), y, z],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      arm: rodPiece(rod, crank, {
        matter: "steel",
        on: "crank",
        at: [side, difference<string>(y, scaled<string>(0.5, crank)), z],
      }),
      knob: rodPiece(knob, knobLength, {
        matter: "plastic",
        on: "crank",
        at: grip,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    },
    moves: {
      crank: {
        type: "hinge",
        range: "endless",
        at: [side, y, z],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      crankGrip: bodyGrip(grip, "x-z", knobLength, knob, { matter: "plastic", on: "crank" }),
    },
  };
}

/** The blank with its guides and the line that runs from the spool through them to the tip. */
function strung(
  params: AutoMovieArchetypeSpinningRod.IPartParams,
  size: Sizes,
  top: Measure,
  leaves: IObjectPart.Point,
): Required<Pick<IObjectPart, "pieces" | "moves" | "sites">> & {
  readonly couplings: ReturnType<typeof bendingRod>["couplings"];
} {
  const { length, gripLength, blankDiameter, tipDiameter, guide, guideWire, line } = size;
  const guides: number = builtCount(params.guides ?? GUIDES, 1);
  const blank: Measure = scaled<string>(0.5, blankDiameter);
  const tip: Measure = scaled<string>(0.5, tipDiameter);
  const under: Measure = sum<string>(blank, sum<string>(scaled<string>(0.5, guide), guideWire));
  const spacing: Measure = scaled<string>(guides === 0 ? 0 : 1 / guides, difference<string>(length, top));
  const free: Measure = difference<string>(length, gripLength);
  const heights: Measure[] = Array.from({ length: guides }, (_, index) =>
    difference<string>(
      difference<string>(length, scaled<string>(0.5, guideWire)),
      scaled<string>(guides - 1 - index, spacing),
    ),
  );
  const radiusAt = (y: Measure): Measure =>
    difference<string>(
      blank,
      product<string>(
        difference<string>(blank, tip),
        quotient<string>(difference<string>(y, gripLength), free),
      ),
    );
  // A link goes from guide to guide, so the line between two of them stays straight on it.
  const rod = bendingRod("bow", {
    stations: [
      { y: gripLength, radius: blank },
      ...heights.slice(0, -1).map((y) => ({ y, radius: radiusAt(y) })),
      { y: length, radius: tip },
    ],
    ...(params.bow !== undefined ? { bend: { most: params.bow } } : {}),
    held: true,
    about: OBJECT_TURNS.Y_TO_NEG_X,
    more: { matter: "plastic", kgPerM3: MATERIAL_DENSITIES.epoxyGlassFibre },
  });
  const pieces: Record<string, IObjectPart.IPiece> = { ...rod.pieces };
  const thread: Measure = scaled<string>(0.5, line);
  const ring: Measure = scaled<string>(0.5, guideWire);
  let from: IObjectPart.Point = leaves;
  for (const [index, y] of heights.entries()) {
    const carrier: Pick<IObjectPart.IPlaced, "on"> = rod.carriers[index]!;
    const at: IObjectPart.Point = [0, y, scaled<string>(-1, under)];
    const bore: Measure = scaled<string>(0.5, guide);
    const outer: Measure = sum<string>(bore, guideWire);
    pieces[`guide${index}`] = turnedPiece(
      [
        { y: scaled<string>(-1, ring), radius: outer, bore },
        { y: ring, radius: outer, bore },
      ],
      { matter: "steel", at, ...carrier },
    );
    // From the ring in to the blank's axis, wherever the blank has narrowed to.
    pieces[`foot${index}`] = rodPiece(ring, blank, {
      matter: "steel",
      at: [0, y, scaled<string>(-0.5, blank)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      ...carrier,
    });
    pieces[`line${index}`] = rodBetween(thread, from, at, { matter: "plastic", ...carrier });
    from = at;
  }
  return {
    pieces,
    moves: rod.moves,
    couplings: rod.couplings,
    sites: {
      tip: {
        ...rod.carriers.at(-1),
        at: [0, length, 0],
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  };
}
