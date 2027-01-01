import { STAGE_SLING_REFERENCE } from "./STAGE_SLING_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStageSling } from "../../../../templates/props/AutoMovieArchetypeStageSling";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { STAGE_SLING_COLORS } from "../hand-tool-geometry/STAGE_SLING_COLORS";
import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { rodBetween } from "../object-parts/rodBetween";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { torusPiece } from "../stand-forms/torusPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A hand sling folded from the pouch at the origin up to its finger loop and release knot. */
export function declareStageSlingPart(
  params: AutoMovieArchetypeStageSling.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeStageSling.REFERENCE = STAGE_SLING_REFERENCE;
  const { size, kg } = ownSizes(
    {
      length: publishedSize(THROWERS_BANDS.sling.length!),
      shaftDiameter: publishedSize(THROWERS_BANDS.sling.shaftDiameter!),
      pouchLength: publishedSize(THROWERS_BANDS.sling.pouchLength!),
      pouchWidth: publishedSize(THROWERS_BANDS.sling.pouchWidth!),
      loop: reference.loop,
      knot: reference.knot,
      mass: reference.mass,
    },
    params,
  );
  const colors = { ...STAGE_SLING_COLORS, ...params.colors };
  const { length, shaftDiameter, pouchLength, pouchWidth, loop, knot } = size;
  const cordR: Measure = times(0.5, shaftDiameter);
  const reach: Measure = times(0.5, less(length, pouchLength));
  const halfPouch: Measure = times(0.5, pouchLength);
  const backPouch: Measure = times(-1, halfPouch);
  const limp: boolean = params.matter !== undefined;
  const handY: Measure = { dimension: "handHeight" };
  const loopMajor: Measure = times(0.5, plus(loop, shaftDiameter));
  const knotR: Measure = times(0.5, knot);

  const pieces: Record<string, IObjectPart.IPiece> = {
    pouch: boxPiece([pouchWidth, shaftDiameter, pouchLength], {
      matter: "leather",
      color: colors.pouch,
    }),
    loop: torusPiece(loopMajor, cordR, {
      matter: "fabric",
      color: colors.cord,
      at: limp ? [0, reach, plus(halfPouch, loopMajor)] : [plus(loopMajor, cordR), handY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
    knot: ballPiece(knotR, {
      matter: "fabric",
      color: colors.cord,
      at: limp ? [0, reach, backPouch] : [times(-1, knotR), handY, 0],
    }),
  };

  if (limp) {
    pieces["cord"] = {
      shape: {
        type: "path",
        points: [
          { x: 0, y: reach, z: halfPouch },
          { x: 0, y: 0, z: halfPouch },
          { x: 0, y: 0, z: backPouch },
          { x: 0, y: reach, z: backPouch },
        ],
        radius: cordR,
        round: true,
      },
      matter: "fabric",
      color: colors.cord,
      ports: {
        pouch: placedPort({}),
        knot: placedPort({ at: [0, reach, backPouch] }),
      },
      mount: [0, reach, halfPouch],
      at: [0, reach, halfPouch],
      yields: { type: "cord", matter: params.matter! },
    };
  } else {
    pieces["cord-loop"] = rodBetween(cordR, [0, 0, halfPouch], [0, handY, 0], {
      matter: "fabric",
      color: colors.cord,
    });
    pieces["cord-release"] = rodBetween(cordR, [0, 0, backPouch], [0, handY, 0], {
      matter: "fabric",
      color: colors.cord,
    });
  }

  const sling = declareObjectPart({
    kg,
    pieces,
    sites: {
      grip: {
        at: limp ? [0, reach, plus(halfPouch, loopMajor)] : [plus(loopMajor, cordR), handY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "span", length: loop, radius: times(0.5, loop) },
        matter: "fabric",
      },
      release: {
        at: limp ? [0, reach, backPouch] : [times(-1, knotR), handY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: knot, radius: knotR },
        matter: "fabric",
      },
      pouch: {
        at: [0, cordR, 0],
        surface: { type: "rectangle", width: pouchWidth, depth: pouchLength },
        matter: "leather",
      },
    },
  });
  if (limp)
    return AutoMovieArchetypePart.assemble({
      ...sling,
      joins: {
        ...sling.joins,
        pouchMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cord", "pouch"), AutoMovieArchetypePart.ref("pouch", "base")),
        knotMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cord", "knot"), AutoMovieArchetypePart.ref("knot", "base")),
      },
    });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(sling, {
        bindings: { strand: reach, endOffset: halfPouch },
        draw: {
          family: "foldedSling",
          units: { strand: "m", endOffset: "m", handHeight: "m" },
          laws: {
            handHeight: {
              type: "offset", distance: "strand", perpendicular: "endOffset", sense: "positive",
            },
          },
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", sling),
  });
}
