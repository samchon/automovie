import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMicrowave } from "../../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { hungDoor } from "../furniture/hungDoor";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { keyField } from "./keyField";

type Dimension = Exclude<AutoMovieArchetypeMicrowave.Dimension, "mass">;

/** Declare a microwave with its back at `Z = 0`, its cavity and door beside a panel of keys. */
export function declareMicrowavePart(params: AutoMovieArchetypeMicrowave.IPartParams = {}): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const { floor, side, door, gap, swing, handle, keys } = { ...AutoMovieArchetypeMicrowave.BUILD, ...own };
  const size = sized<Dimension>(middled<AutoMovieArchetypeMicrowave.Dimension>(AutoMovieArchetypeMicrowave.BANDS), stated);
  const { height, width, depth, cavityHeight, cavityWidth, cavityDepth } = size;
  const west: PartMeasure = times(-0.5, width);
  const east: PartMeasure = times(0.5, width);
  const cavity: PartMeasure = plus(west, side);
  const panel: PartMeasure = plus(cavity, cavityWidth);
  const shell: PartMeasure = minus(depth, door);
  const ceiling: PartMeasure = plus(floor, cavityHeight);
  const rear: PartMeasure = minus(shell, cavityDepth);
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          bottom: blockSolid("steel", [west, 0, 0], [panel, floor, shell], heft(2)),
          roof: blockSolid("steel", [west, ceiling, 0], [panel, height, shell], heft(2)),
          side: blockSolid("steel", [west, floor, 0], [cavity, ceiling, shell], heft(1)),
          back: blockSolid("steel", [cavity, floor, 0], [panel, ceiling, rear], heft(1.5)),
          panel: blockSolid("steel", [panel, 0, 0], [east, height, depth], heft(3)),
        },
        sites: {
          inside: {
            ...padContact(
              [cavityWidth, cavityDepth],
              [plus(cavity, times(0.5, cavityWidth)), floor, minus(shell, times(0.5, cavityDepth))],
              facing("+y"),
            ),
            height: cavityHeight,
          },
          top: padContact([width, depth], [0, height, times(0.5, depth)], facing("+y")),
        },
      },
      door: hungDoor({
        sign: -1,
        edge: west,
        width: minus(minus(panel, west), gap),
        low: 0,
        high: height,
        face: depth,
        leaf: door,
        material: "glass",
        swing,
        kg: 2,
        pull: {
          name: "doorGrip",
          height: times(0.5, height),
          inset: handle.inset,
          length: handle.length,
          diameter: times(2, handle.radius),
          clearance: minus(handle.stand, handle.radius),
        },
      }),
    },
    groups: [keyField(keys, [times(0.5, plus(panel, east)), times(0.5, height), depth])],
    totalKg: mass ?? middling(AutoMovieArchetypeMicrowave.BANDS.mass!),
    drawings,
  });
}
