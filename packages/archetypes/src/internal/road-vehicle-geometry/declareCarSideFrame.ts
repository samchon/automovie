import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { declareCarPanel } from "./declareCarPanel";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * What stands still round the side windows: on each side the roof's rail over all of them, and
 * the quarter light between the windscreen's pillar and the front door. The rail ends a shut
 * line over the glass that the doors carry.
 */
export function declareCarSideFrame(l: ICarLayout): ICarGroup {
  const { belt, half, z } = l;
  const { door, pillar, sheet } = l.build;
  const eaves = difference(l.top, sheet.roof);
  const head = sum(sum(belt, l.d.windowHeight), door.gap);
  const foot = shiftCarAnchor(l.at.firewall, { y: difference(belt, l.floor) });
  const crown = shiftCarAnchor(l.at.firewall, {
    y: difference(eaves, l.floor),
    z: difference<CarDimension>(0, pillar.lean),
  });
  // Where the windscreen's pillar passes the rail's lower edge.
  const crossing: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: foot,
      toward: { to: crown },
      stop: { plane: { part: null, offset: { y: head } } },
    },
  };
  const panels = (
    [
      ["left", 1],
      ["right", -1],
    ] as const
  ).flatMap(([side, sign]) => [
    declareCarPanel({
      id: `roof-rail-${side}`,
      sign,
      inside: difference(half, sheet.skin),
      thickness: sheet.skin,
      outer: [{ x: z.doorEnd, y: head }, crossing, crown, { x: z.doorEnd, y: eaves }],
      ...l.looks.body,
    }),
    declareCarPanel({
      // On the wing's upper edge, along the outside of the pillar.
      id: `window-quarter-${side}`,
      sign,
      inside: difference(half, sheet.skin),
      thickness: door.glass,
      outer: [{ x: z.hinge, y: belt }, foot, crossing, { x: z.hinge, y: head }],
      ...l.looks.glass,
    }),
  ]);
  return {
    parts: panels.map(({ part }) => part),
    connections: panels.map(({ connection }) => connection),
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
