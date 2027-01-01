import { STAGE_PRIMING_WIRE_REFERENCE } from "./STAGE_PRIMING_WIRE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStagePrimingWire } from "../../../../templates/props/AutoMovieArchetypeStagePrimingWire";
import { MEASURE } from "../authored-measures/MEASURE";
import { HAND_TOOL_SHARES } from "../hand-tool-geometry/HAND_TOOL_SHARES";
import { PRIMING_WIRE } from "../hand-tool-geometry/PRIMING_WIRE";
import { STAGE_PRIMING_WIRE_COLORS } from "../hand-tool-geometry/STAGE_PRIMING_WIRE_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { torusPiece } from "../stand-forms/torusPiece";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A field gun's priming wire standing along `+Y`, its ring at the bottom and point on top. */
export function declareStagePrimingWirePart(
  params: AutoMovieArchetypeStagePrimingWire.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeStagePrimingWire.REFERENCE = STAGE_PRIMING_WIRE_REFERENCE;
  const { size, kg } = ownSizes(
    {
      length: MEASURE.plus(PRIMING_WIRE.ring, PRIMING_WIRE.field),
      wire: PRIMING_WIRE.wire,
      ring: PRIMING_WIRE.ring,
      mass: reference.mass,
    },
    params,
    [params.pointLength],
  );
  const colors = { ...STAGE_PRIMING_WIRE_COLORS, ...params.colors };
  const { length, wire, ring } = size;
  const pointLength: Measure = params.pointLength ?? times(HAND_TOOL_SHARES.primingWire.pointLength, wire);
  const wireR: Measure = times(0.5, wire);
  const ringR: Measure = times(0.5, less(ring, wire));
  const stem: Measure = less(length, ring);

  return declareObjectPart({
    kg,
    pieces: {
      ring: torusPiece(ringR, wireR, {
        matter: "steel",
        color: colors.wire,
        at: [0, times(0.5, ring), 0],
        turn: tilted("z", -90),
      }),
      stem: turnedPiece(
        [
          { y: 0, radius: wireR },
          { y: less(stem, pointLength), radius: wireR },
          { y: stem, radius: 0 },
        ],
        {
          matter: "steel",
          color: colors.wire,
          at: [0, ring, 0],
        },
      ),
    },
    sites: {
      grip: {
        at: [0, times(0.5, ring), 0],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
        surface: { type: "span", length: ring, radius: wireR },
        matter: "steel",
      },
      face: {
        at: [0, length, 0],
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
