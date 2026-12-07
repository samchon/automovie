import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeSeesaw } from "../../architecture/AutoMovieArchetypeSeesaw";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { SEESAW_HANDLE as HANDLE } from "./SEESAW_HANDLE";
import { SEESAW_RISE as RISE } from "./SEESAW_RISE";
import { SEESAW_SEAT as SEAT } from "./SEESAW_SEAT";
import type { SeesawBeamEnd } from "./SeesawBeamEnd";
import type { SeesawHandSide } from "./SeesawHandSide";
import { seesawHandleId as handleId } from "./seesawHandleId";

/**
 * The beam with its seats and handles as one rigid model whose origin is the
 * pivot: the front seat at `+z`, the rear seat at `-z`, each rider facing the
 * pivot with a handle inboard of the seat.
 */
export function beamSeesawArchetype(
  seesaw: Pick<AutoMovieArchetype<AutoMovieArchetypeSeesaw.Affordance, AutoMovieArchetypeSeesaw.Dimension>, "dimensions">,
): AutoMovieArchetype<AutoMovieArchetypeSeesaw.BeamAffordance, AutoMovieArchetypeSeesaw.BeamDimension> {
  const length: number = seesaw.dimensions.length!;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSeesaw.BeamDimension> =
    new AutoMovieArchetypeDrawSession(
      "seesawBeam",
      { length: "m", mass: "kg" },
      undefined,
      {},
    );
  draw.derive("length", length);
  // 12 kg a metre of steel beam: a provisional construction estimate.
  const mass: number = draw.derive("mass", 12 * length);
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeSeesaw.BeamAffordance, AutoMovieArchetypeSeesaw.BeamDimension> =
    new AutoMovieArchetypeBuilder({
      name: "seesaw beam",
      material: "steel",
      draw,
    });
  builder.box(
    "beam",
    AutoMovieEngineVector3.create(0.12, 0.08, length),
    AutoMovieEngineVector3.create(0, 0, 0),
    { color: "#ffb703" },
  );
  for (const end of [1, -1] satisfies SeesawBeamEnd[]) {
    const name: string = end > 0 ? "front" : "rear";
    const seatZ: number = end * (length / 2 - 0.15);

    // Each rider faces the pivot: +Z of the seat frame points to -end,
    // so its +X, the frame's line, runs along -end in x.
    builder.affordance({
      id: end > 0 ? "frontSeat" : "rearSeat",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, SEAT, seatZ - end * 0.15),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(-end, 0, 0),
      ),
      extent: null,
      width: 0.3,
      depth: 0.3,
    });
    const handleZ: number = seatZ - end * HANDLE;
    builder.rod(
      `${name}HandleBar`,
      0.015,
      AutoMovieEngineVector3.create(-0.15, SEAT + RISE, handleZ),
      AutoMovieEngineVector3.create(0.15, SEAT + RISE, handleZ),
      { color: "#333333" },
    );
    for (const hand of ["Left", "Right"] satisfies SeesawHandSide[]) {
      // The rider's left lies along -end in x.
      const x: number = (hand === "Left" ? -end : end) * 0.12;
      builder.affordance({
        id: handleId(end, hand),
        kind: "handle",
        symmetry: "round",
        grip: "power",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(x, SEAT + RISE, handleZ),
          AutoMovieEngineVector3.create(0, 0, end),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        length: 0.1,
        aperture: 0.03,
      });
    }
  }
  return builder.build(mass);
}
