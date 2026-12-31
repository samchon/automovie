import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeHighChair } from "../../../models/furniture/AutoMovieArchetypeHighChair";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { cornerCopies } from "../mechanism/cornerCopies";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

/** Declare a child's seat on four splayed legs, with a tray over its sides where one is asked. */
export function declareHighChairPart(params: AutoMovieArchetypeHighChair.IPartParams = {}): IAutoMoviePartAssembly {
  const { tray = false, mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = { ...AutoMovieArchetypeHighChair.TRAY_REFERENCE, ...AutoMovieArchetypeHighChair.REFERENCE };
  const size = sized<Exclude<AutoMovieArchetypeHighChair.Dimension, "mass">>(reference, stated);
  const { seatHeight, seatWidth, seatDepth, shell, height } = size;
  const radius: PartMeasure = times(0.5, size.leg);
  const x: PartMeasure = times(0.5, seatWidth);
  const z: PartMeasure = times(0.5, seatDepth);
  const under: PartMeasure = minus(seatHeight, shell);
  const side: PartMeasure = plus(seatHeight, size.sideHeight);
  const feet = cornerCopies(
    minus(times(0.5, size.width), radius),
    minus(times(0.5, size.depth), radius),
    radius,
  );
  const heads = cornerCopies(minus(x, radius), minus(z, radius), under);
  const board = (low: PartPoint, high: PartPoint, kg: number): IPartSolid =>
    blockSolid("polypropylene", low, high, heft(kg));
  const lay: PartMeasure = minus(size.trayRoom, z);
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          foot: ballSolid("steel", radius, [0, 0, 0], { copies: feet, ...heft(0.05) }),
          ...Object.fromEntries(
            Object.keys(feet).map((corner) => [
              `leg-${corner}`,
              barSolid("steel", [radius, 0], feet[corner]!, heads[corner]!, heft(0.7)),
            ]),
          ),
          seat: board([times(-1, x), under, times(-1, z)], [x, seatHeight, z], 1),
          back: board(
            [minus(times(-1, x), shell), under, minus(times(-1, z), shell)],
            [plus(x, shell), height, times(-1, z)],
            1.4,
          ),
          sideLeft: board([x, under, times(-1, z)], [plus(x, shell), side, z], 0.6),
          sideRight: board(
            [minus(times(-1, x), shell), under, times(-1, z)],
            [times(-1, x), side, z],
            0.6,
          ),
          ...(tray
            ? {
                tray: board(
                  [times(-0.5, size.trayWidth), side, lay],
                  [
                    times(0.5, size.trayWidth),
                    plus(side, size.trayThickness),
                    plus(lay, size.trayDepth),
                  ],
                  1,
                ),
              }
            : {}),
        },
        sites: {
          seat: seatContact([seatWidth, seatDepth], [0, seatHeight, z]),
          ...(tray
            ? {
                top: padContact(
                  [size.trayWidth, size.trayDepth],
                  [0, plus(side, size.trayThickness), plus(lay, times(0.5, size.trayDepth))],
                  facing("+y"),
                ),
              }
            : {}),
        },
      },
    },
    totalKg: mass ?? usual,
    drawings,
  });
}
