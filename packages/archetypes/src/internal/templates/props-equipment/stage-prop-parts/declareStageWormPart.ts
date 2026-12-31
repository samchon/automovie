import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../../../templates/props/AutoMovieArchetypeStageWorm";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIELD_IMPLEMENTS_ASH } from "../hand-tool-geometry/FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_WORM } from "../hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import { STAGE_WORM_BUILD } from "../hand-tool-geometry/STAGE_WORM_BUILD";
import { STAGE_WORM_COLORS } from "../hand-tool-geometry/STAGE_WORM_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A 6-pdr field gun worm standing along `+Y` on its iron coil, ash staff above.
 *
 * Its `iron` is a part of its own, which `ironMass` weighs. The staff takes what the whole
 * leaves it, or weighs by its ash where no whole is known.
 */
export function declareStageWormPart(
  params: AutoMovieArchetypeStageWorm.IPartParams = {},
): IAutoMoviePartAssembly {
  const { size, kg: known } = ownSizes(
    {
      length: FIELD_IMPLEMENTS_WORM.length,
      shaftDiameter: FIELD_IMPLEMENTS_WORM.staff,
      ironLength: FIELD_IMPLEMENTS_WORM.iron,
      socketLength: FIELD_IMPLEMENTS_WORM.socket,
      socketDiameter: FIELD_IMPLEMENTS_WORM.socketDiameter,
      neckDiameter: FIELD_IMPLEMENTS_WORM.neckDiameter,
      coilDiameter: FIELD_IMPLEMENTS_WORM.circle,
      branchDiameter: FIELD_IMPLEMENTS_WORM.branchDiameter,
      mass: FIELD_IMPLEMENTS_WORM.mass,
    },
    params,
    [params.build],
  );
  // The published whole holds for the published staff, whatever iron is on it.
  const published: boolean = params.kg === undefined && known !== undefined;
  const ironKg: Measure | undefined =
    params.ironMass ?? (published ? FIELD_IMPLEMENTS_WORM.wormMass : undefined);
  const kg: Measure | undefined = published
    ? plus(less(FIELD_IMPLEMENTS_WORM.mass, FIELD_IMPLEMENTS_WORM.wormMass), ironKg!)
    : known;
  const build = { ...STAGE_WORM_BUILD, ...params.build };
  const colors = { ...STAGE_WORM_COLORS, ...params.colors };
  const {
    length,
    shaftDiameter,
    ironLength,
    socketLength,
    socketDiameter,
    neckDiameter,
    coilDiameter,
    branchDiameter,
  } = size;

  const room: Measure = less(ironLength, socketLength);
  const out: Measure = times(0.5, less(coilDiameter, branchDiameter));
  const branchR: Measure = times(0.5, branchDiameter);
  const staffLen: Measure = less(length, ironLength);
  const staffMidY: Measure = plus(ironLength, times(0.5, staffLen));
  const tip = times(build.point, branchDiameter);
  const point = (x: Measure): IObjectPart.IPiece =>
    turnedPiece(
      [
        { y: 0, radius: times(build.tip, branchDiameter) },
        { y: tip, radius: times(build.taper, branchR) },
      ],
      { matter: "iron", color: colors.iron, at: [x, 0, 0] },
    );
  const branchPath = (start: number): IObjectPart.IPiece => ({
    shape: {
      type: "path",
      points: [{ x: 0, y: tip, z: 0 }, { x: 0, y: room, z: 0 }],
      radius: branchR,
      round: true,
      helix: {
        start,
        turns: build.turns,
        radius: out,
        rise: less(times(build.wound, room), tip),
        segmentsPerTurn: 12,
        taper: build.taper,
      },
    },
    matter: "iron",
    color: colors.iron,
  });

  const iron = declareObjectPart({
    kg: ironKg ?? (kg === undefined ? undefined : "allocated"),
    pieces: dressPieces(
      {
        branchLeftPoint: point(out),
        branchRightPoint: point(times(-1, out)),
        branchLeft: branchPath(0),
        branchRight: branchPath(180),
        socket: turnedPiece(
          [
            { y: 0, radius: times(0.5, neckDiameter) },
            { y: socketLength, radius: times(0.5, socketDiameter) },
          ],
          { matter: "iron", color: colors.iron, at: [0, room, 0] },
        ),
      },
      PROP_DETAILS.worm,
    ),
  });

  return declareObjectPart({
    kg,
    components: { iron: { part: iron } },
    pieces: dressPieces(
      {
        staff: rodPiece(times(0.5, shaftDiameter), staffLen, {
          matter: "wood",
          kgPerM3: FIELD_IMPLEMENTS_ASH,
          color: colors.staff,
          at: [0, staffMidY, 0],
        }),
      },
      PROP_DETAILS.worm,
    ),
    sites: {
      face: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(0.5, coilDiameter) },
        matter: "iron",
      },
      grip: bodyGrip([0, staffMidY, 0], "y-z", staffLen, times(0.5, shaftDiameter), {
        matter: "wood",
      }),
    },
  });
}
