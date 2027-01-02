import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A tapered nursery pot with its proud rim band, grip site and interior room bounds. */
export function buildNurseryPot(
  size: {
    readonly potTopDiameter: M;
    readonly potBottomDiameter: M;
    readonly potHeight: M;
    readonly potWall: M;
  },
  rim: number,
  color: string,
  allocated: boolean,
  potDensity?: number,
): {
  readonly potLeaf: IAutoMoviePartLeaf;
  readonly rimLeaf: IAutoMoviePartLeaf;
  readonly bandHeight: M;
  readonly bandY: M;
  readonly potSite: AutoMovieArchetypeContact.Site;
  readonly room: {
    readonly floor: M;
    readonly top: M;
    readonly bottomRadius: M;
    readonly topRadius: M;
  };
} {
  const { potHeight, potWall } = size;
  const foot: M = AutoMovieArchetypeMeasure.product([0.5, size.potBottomDiameter]);
  const outer: M = AutoMovieArchetypeMeasure.product([0.5, size.potTopDiameter]);
  const wall: M = AutoMovieArchetypeMeasure.difference(outer, potWall);
  const band: M = AutoMovieArchetypeMeasure.product([rim, potHeight]);
  const bandHeight: M = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(1, rim),
    potHeight,
  ]);
  const matter = {
    ...(allocated
      ? potDensity === undefined
        ? AutoMovieArchetypeMatter.shared("plastic")
        : { ...AutoMovieArchetypeMatter.shared("plastic"), weight: { type: "allocated" as const, density: AutoMovieArchetypeMeasure.product([1000, potDensity]) } }
      : AutoMovieArchetypeMatter.weighed("plastic")),
    color,
  };
  const potLeaf = AutoMovieArchetypeTurned.vessel({
    matter,
    stations: [
      { y: 0, radius: foot },
      { y: band, radius: wall },
      { y: potHeight, radius: wall },
    ],
    wall: potWall,
    floor: potWall,
  });
  const rimLeaf = AutoMovieArchetypeBar.straight({
    matter,
    length: bandHeight,
    radius: outer,
    bore: wall,
  });
  const potSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([potWall, band])]), 0],
      [-1, 0, 0],
      [0, 1, 0],
    ),
    length: AutoMovieArchetypeMeasure.difference(band, potWall),
    radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([foot, wall])]),
  });
  return {
    potLeaf,
    rimLeaf,
    bandHeight,
    bandY: band,
    potSite,
    room: {
      floor: potWall,
      top: band,
      bottomRadius: AutoMovieArchetypeMeasure.difference(foot, potWall),
      topRadius: AutoMovieArchetypeMeasure.difference(wall, potWall),
    },
  };
}
