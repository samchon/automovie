import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_SADDLE_TREE_CHANNEL } from "./EQUINE_SADDLE_TREE_CHANNEL";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
import type { IEquineSaddleTreeBar } from "./IEquineSaddleTreeBar";
import type { IEquineSaddleTreeProps } from "./IEquineSaddleTreeProps";
import type { IEquineSaddleTreeSection } from "./IEquineSaddleTreeSection";

/**
 * Lay one coarse connected riding saddle on the actual trunk capsule. The
 * bearing deck spans a flat sit-bone region and meets a narrowing forward
 * twist and raised end sections (EP2275382A2, description of the saddle tree).
 * L'Arçonnerie Française's jumping and dressage trees both publish 260 mm
 * broad and 125 mm twist widths; Stübben publishes a 50 mm jumping panel gap.
 * The end ramps use the existing crest envelope as their longitudinal run.
 * Half of the original shell thickness forms the deck and the other half
 * clears the spine between the separately attached underside panels.
 * @param builder The physical horse builder, before its tack is closed.
 * @param props Seat envelope, tree station and installed barrel.
 * @returns The actual tree edge at the stirrup bar's station.
 */
export function layEquineSaddleTree(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  props: IEquineSaddleTreeProps,
): IEquineSaddleTreeBar {
  const { centre, top, length, bar, barrel, share }: IEquineSaddleTreeProps =
    props;
  const rear: number = centre - length / 2;
  const front: number = centre + length / 2;
  const rise: number = EQUINE_SADDLE_TREE_STOCK.gripRise +
    EQUINE_SADDLE_TREE_STOCK.gripRadius;
  const bottom: number = top - EQUINE_SADDLE_TREE_STOCK.deck / 2;
  const panBack: number = rear + rise;
  const panFront: number = bar - rise;
  const width: number = EQUINE_SADDLE_TREE_WIDTHS.broad;
  const half: number = width / 2;
  const waist: number = EQUINE_SADDLE_TREE_WIDTHS.twist / 2;
  const color: string = "#4a3324";
  const skin: AutoMovieArchetypeBuilder.IOptions = { color, share: 0 };
  function section(
    z: number,
    edge: number,
    peak: number,
  ): IEquineSaddleTreeSection {
    return {
      z,
      half: edge,
      bottom,
      top: peak,
    };
  }
  const sittingBack: IEquineSaddleTreeSection = section(panBack, half, top);
  const sittingFront: IEquineSaddleTreeSection = section(panFront, half, top);
  const twist: IEquineSaddleTreeSection = section(bar, waist, top);
  const pommelBase: IEquineSaddleTreeSection = section(
    front - rise,
    waist,
    top,
  );
  function points(station: IEquineSaddleTreeSection): IAutoMovieVector3[] {
    return [-station.half, station.half].flatMap(
      (x: number): IAutoMovieVector3[] => [
        AutoMovieCoreVector3.create(x, station.bottom, station.z),
        AutoMovieCoreVector3.create(x, station.top, station.z),
      ],
    );
  }
  function join(
    id: string,
    a: IEquineSaddleTreeSection,
    b: IEquineSaddleTreeSection,
  ): void {
    builder.convex(id, [...points(a), ...points(b)], undefined, skin);
  }

  builder.box(
    "saddle",
    AutoMovieCoreVector3.create(width, top - bottom, panFront - panBack),
    AutoMovieCoreVector3.create(
      0,
      (top + bottom) / 2,
      (panFront + panBack) / 2,
    ),
    { color, share },
  );
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, top, panFront),
    ),
    extent: null,
    depth: panFront - panBack,
    width,
    astride: true,
    mount: "left",
    footrests: props.footrests,
  });
  join("saddle-twist", sittingFront, twist);
  join("saddle-waist", twist, pommelBase);
  join(
    "saddle-pommel",
    pommelBase,
    section(
      front,
      props.trickGripHalf ?? waist,
      top + EQUINE_SADDLE_TREE_STOCK.gripRise,
    ),
  );
  join(
    "saddle-cantle",
    section(
      rear,
      EQUINE_SADDLE_TREE_STOCK.gripHalf,
      top + EQUINE_SADDLE_TREE_STOCK.gripRise,
    ),
    sittingBack,
  );

  for (const [id, z] of [
    ["pommel", front],
    ["cantle", rear],
  ] as const) {
    const grip: IAutoMovieVector3 = AutoMovieCoreVector3.create(
      0,
      top + EQUINE_SADDLE_TREE_STOCK.gripRise,
      z,
    );
    builder.rod(
      id,
      EQUINE_SADDLE_TREE_STOCK.gripRadius,
      { ...grip, x: -EQUINE_SADDLE_TREE_STOCK.gripHalf },
      { ...grip, x: EQUINE_SADDLE_TREE_STOCK.gripHalf },
      skin,
    );
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.upright(grip),
      extent: null,
      grip: "power",
      aperture: 2 * EQUINE_SADDLE_TREE_STOCK.gripRadius,
      length: 2 * EQUINE_SADDLE_TREE_STOCK.gripHalf,
    });
  }

  // Keep the rigid fitted panels outside the complete curved trunk. In each
  // cross-section the bottom is tangent to the barrel's oval, so its edges
  // cannot cut the barrel. The tangent from the panels' bottom on the spine
  // touches the oval at `reach` out from the median plane.
  const inner: number = EQUINE_SADDLE_TREE_CHANNEL / 2;
  const flank: number = barrel.section.halfWidth;
  const depth: number = barrel.section.halfDepth;
  const axis: number = barrel.from.y;
  const ceiling: number = bottom - axis;
  const reach: number = flank * Math.sqrt(1 - (depth / ceiling) ** 2);
  const bearing: number = Math.min((inner + waist) / 2, reach);
  const vertical: number = depth * Math.sqrt(1 - (bearing / flank) ** 2);
  function panel(
    a: IEquineSaddleTreeSection,
    b: IEquineSaddleTreeSection,
    name: string,
  ): void {
    const from: number = Math.max(a.z, barrel.from.z);
    const to: number = Math.min(b.z, barrel.to.z);
    if (to <= from) return;
    for (const side of [-1, 1]) {
      function at(z: number): IAutoMovieVector3[] {
        const edge: number =
          a.half + ((b.half - a.half) * (z - a.z)) / (b.z - a.z);
        return [inner, edge].flatMap((x: number): IAutoMovieVector3[] => {
          const under: number =
            axis +
            (depth * depth * (1 - (bearing * x) / (flank * flank))) / vertical;
          return [
            AutoMovieCoreVector3.create(side * x, under, z),
            AutoMovieCoreVector3.create(side * x, bottom, z),
          ];
        });
      }
      builder.convex(
        `saddle-panel-${name}-${side}`,
        [...at(from), ...at(to)],
        undefined,
        skin,
      );
    }
  }
  panel(sittingBack, sittingFront, "pan");
  panel(sittingFront, twist, "waist");

  return { x: twist.half, y: (twist.bottom + twist.top) / 2 };
}
