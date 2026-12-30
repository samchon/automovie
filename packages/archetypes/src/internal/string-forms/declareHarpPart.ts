import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { HARP_BUILD } from "../harp/HARP_BUILD";
import { HARP_DRESS } from "../harp/HARP_DRESS";
import { HARP_NECK } from "../harp/HARP_NECK";
import { neckRise } from "../harp/neckRise";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const FRAME = { matter: "wood", kgPerM3: MATERIAL_DENSITIES.maple } as const;

/**
 * The foot, a hollow base that is declared solid, kg/m³. With this density the reference harp has
 * its reference mass.
 */
const FOOT = { matter: "wood", kgPerM3: 264 } as const;

const SOUNDBOARD = { matter: "wood", kgPerM3: MATERIAL_DENSITIES.spruce } as const;
const NYLON = { matter: "plastic", kgPerM3: MATERIAL_DENSITIES.nylon } as const;

/**
 * A floor harp: a foot, a leaning hollow sound box, a pillar, a curved neck and its row of strings,
 * which stand on the soundboard and pass the neck at its side to the pins they are tuned by.
 */
export function declareHarpPart(
  params: AutoMovieArchetypeHarp.IPartParams,
  reference: typeof AutoMovieArchetypeHarp.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeHarp.IBuild = { ...HARP_BUILD, ...params.build };
  const { pitches, row, pins } = build;
  const { height, depth, shoulderHeight, footHeight, boxWidth, boxThickness, neckWidth } = size;
  const neckEnd: Measure = plus(shoulderHeight, size.neckRise);
  const necks = (value: Measure): Measure => times(value, neckWidth);

  // The box leans back from the foot under the pillar to its top over the origin.
  const climb: Measure = less(shoulderHeight, footHeight);
  const length = { dimension: "boardLength" };
  // Every panel shares the board's lower end and lean. Its mount is in the panel's own frame.
  const onBox = (out: Measure, side: Measure, up: Measure): IObjectPart.IPlaced & {
    mount: IObjectPart.Point;
  } => ({
    at: [side, footHeight, depth],
    mount: [0, times(-1, up), times(-1, out)],
    turns: [{ axis: "x", degrees: times(-1, { dimension: "boardLean" }) }],
  });
  const board: Measure = times(build.board, boxThickness);
  const face: Measure = times(0.5, less(boxThickness, board));
  const flank: Measure = times(0.5, less(boxWidth, board));
  const cavity: Measure = less(boxThickness, times(2, board));
  const plank = (
    width: Measure,
    thick: Measure,
    out: Measure,
    side: Measure,
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
  ): IObjectPart.IPiece =>
    boxPiece([width, length, thick], { ...more, ...onBox(out, side, times(0.5, length)) });
  const end = (up: Measure): IObjectPart.IPiece =>
    boxPiece([less(boxWidth, times(2, board)), board, cavity], {
      ...FRAME,
      ...onBox(0, 0, up),
    });

  /** The neck's bends from the pillar to the sound box, over a straight line. */
  const bends = [{ at: 0, rise: 0 }, ...build.neck, { at: 1, rise: 0 }];
  /** Height of the neck's middle a share of the way from the pillar to the sound box. */
  const course = (at: Measure): Measure =>
    plus(times(less(1, at), height), times(at, neckEnd), times(neckRise(bends, at), depth));
  /** One edge of the neck's outline, half its height off its middle. */
  const edge = (side: 0.5 | -0.5) =>
    bends.map(({ at }) => ({
      x: times(less(1, at), depth),
      y: plus(course(at), necks(times(side, build.neckHeight))),
    }));
  /** The strings hang in the harp's middle, and the neck stands beside them. */
  const neckX: Measure = necks(less(-0.5, pins.aside));
  const pillar: Measure = less(height, footHeight);
  const pieces: Record<string, IObjectPart.IPiece> = {
    foot: boxPiece([boxWidth, footHeight, depth], {
      ...FOOT,
      at: [0, times(0.5, footHeight), plus(times(0.5, depth), boxThickness)],
    }),
    soundBoard: plank(boxWidth, board, face, 0, SOUNDBOARD),
    boxBack: plank(boxWidth, board, times(-1, face), 0, FRAME),
    boxRight: plank(board, cavity, 0, flank, FRAME),
    boxLeft: plank(board, cavity, 0, times(-1, flank), FRAME),
    boxFoot: end(times(0.5, board)),
    boxTop: end(less(length, times(0.5, board))),
    pillar: rodPiece(times(0.5, size.pillarDiameter), pillar, {
      ...FRAME,
      at: [0, plus(footHeight, times(0.5, pillar)), depth],
    }),
    neck: {
      ...FRAME,
      // Its outline lies in the plane of the strings, +X toward the pillar.
      at: [neckX, 0, 0],
      turn: OBJECT_TURNS.X_TO_POS_Z,
      shape: {
        type: "extrusion",
        outer: [...edge(0.5), ...edge(-0.5).reverse()],
        depth: neckWidth,
      },
      drawing: HARP_NECK,
    },
    neckBlock: boxPiece([neckWidth, size.neckRise, neckWidth], {
      ...FRAME,
      at: [0, plus(shoulderHeight, times(0.5, size.neckRise)), 0],
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    shoulder: {
      at: [0, shoulderHeight, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "rectangle", width: boxWidth, depth: boxThickness },
      matter: "wood",
    },
  };
  for (const [index, pitch] of pitches.entries()) {
    const rank: Measure = MEASURE.over(index, MEASURE.most(1, less(pitches.length, 1)));
    const at: Measure = plus(row.from, times(less(row.to, row.from), rank));
    const z: Measure = times(less(1, at), depth);
    const top: Measure = course(at);
    // Each string hangs plumb from its pin to the outer face of the leaning soundboard.
    const bottom: Measure = plus(
      footHeight,
      times(at, climb),
      { dimension: "faceRise" },
    );
    const radius: Measure = times(times(0.5, less(1, times(less(1, build.highest), rank))), size.stringDiameter);
    const long: Measure = less(top, bottom);
    const middle: IObjectPart.Point = [0, times(0.5, plus(bottom, top)), z];
    pieces[`string${pitch}`] = rodPiece(radius, long, { ...NYLON, at: middle });
    pieces[`string${pitch}Pin`] = rodPiece(
      necks(times(0.5, pins.thick)),
      necks(plus(1, pins.out, pins.aside, pins.past)),
      {
        matter: "steel",
        at: [plus(neckX, necks(times(0.5, less(plus(pins.aside, pins.past), pins.out)))), top, z],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        on: `pin${pitch}`,
      },
    );
    // A crank turns it on without an end. The string's pull does not follow it.
    moves[`pin${pitch}`] = {
      type: "hinge",
      range: "endless",
      at: [neckX, top, z],
      turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
    };
    sites[`string${pitch}`] = bodyGrip(middle, "y+x", long, radius, { matter: "plastic" });
  }
  return passedOn(declareObjectPart({ kg, pieces: dressPieces(pieces, HARP_DRESS), moves, sites }), {
    bindings: { climb, depth, faceOffset: times(0.5, boxThickness) },
    draw: {
      family: "harpSoundboard",
      units: {
        climb: "m", depth: "m", faceOffset: "m", boardLength: "m", boardLean: "degrees", faceRise: "m",
      },
      laws: {
        boardLength: { type: "distance", offsets: ["depth", "climb"] },
        boardLean: { type: "inclination", rise: "depth", run: "climb" },
        faceRise: { type: "incline", projection: "faceOffset", angle: "boardLean", axis: "across" },
      },
    },
  });
}
