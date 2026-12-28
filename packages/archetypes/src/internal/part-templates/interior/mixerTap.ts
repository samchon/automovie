import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeMixer } from "../../../models/architecture/interior/AutoMovieArchetypeMixer";
import { FIXTURE_DRESSES } from "../../fixture-detail/FIXTURE_DRESSES";
import type { IPartJoint } from "../mechanism/IPartJoint";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { roundContact } from "../mechanism/roundContact";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/**
 * Declare a mixer tap that stands on its deck at the origin with its spout toward `+Z`.
 *
 * Its lever turns on a frame without a solid and lifts on that frame, so the spout and its mouth
 * stay where they are.
 *
 * @param size The body, the way of its mouth out from the axis and up from the deck, the lever
 *   and its greatest lift.
 * @param made The names of the lever's turn and of its grip, the range of that turn, the material,
 *   the mass of the whole in kilograms and the water, if any runs.
 */
export function mixerTap(
  size: Readonly<
    Record<
      | "height"
      | "diameter"
      | "outlet"
      | "reach"
      | "spoutDiameter"
      | "leverWidth"
      | "leverHeight"
      | "leverDepth"
      | "lift",
      PartMeasure
    >
  >,
  made: Readonly<{
    turn: string;
    grip: string;
    range: IPartJoint["range"];
    material: IPartSolid["material"];
    mass: number;
    stream?: AutoMovieArchetypeMixer.IStream;
    drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }>,
): IAutoMoviePartAssembly {
  const { height, outlet, reach, leverWidth, leverHeight, leverDepth } = size;
  const { material, stream } = made;
  const radius: PartMeasure = times(0.5, size.diameter);
  const back: PartMeasure = times(-1, radius);
  const spout: PartMeasure = times(0.5, size.spoutDiameter);
  const mouth: PartPoint = [0, outlet, reach];
  const middle: PartMeasure = plus(back, times(0.5, leverDepth));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          body: {
            ...tubeSolid(material, [radius, 0], height, [0, 0, 0], heft(5)),
            drawing: FIXTURE_DRESSES.mixer,
          },
          // It ends round its mouth.
          spout: {
            ...tubeSolid(
              material,
              [spout, 0],
              plus(reach, spout),
              [0, plus(outlet, spout), 0],
              { turn: facing("+z"), ...heft(2) },
            ),
            drawing: FIXTURE_DRESSES.spout,
          },
        },
        sites: { mouth: roundContact(spout, mouth, facing("-y")) },
        ports: { mount: { at: [0, 0, 0], accepts: "base" } },
      },
      [made.turn]: {
        joint: {
          type: "hinge",
          at: [0, height, 0],
          turn: facing("+y"),
          range: made.range,
        },
      },
      lift: {
        on: made.turn,
        joint: {
          type: "hinge",
          at: [0, height, back],
          turn: facing("-x"),
          range: [0, size.lift],
        },
        solids: {
          lever: boxSolid(
            material,
            [leverWidth, leverHeight, leverDepth],
            [0, plus(height, times(0.5, leverHeight)), middle],
            heft(2),
          ),
        },
        sites: {
          // The free half of the lever.
          [made.grip]: padContact(
            [leverWidth, times(0.5, leverDepth)],
            [0, plus(height, leverHeight), plus(back, times(0.75, leverDepth))],
            facing("+y"),
          ),
        },
      },
    },
    ...(stream === undefined
      ? {}
      : {
          channels: [releasing("pouring")],
          outlets: {
            water: {
              at: mouth,
              turn: facing("-y"),
              by: "pouring",
              material: "water",
              ...stream,
            },
          },
        }),
    totalKg: made.mass,
    drawings: made.drawings,
  });
}
