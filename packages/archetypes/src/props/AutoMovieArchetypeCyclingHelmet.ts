import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as WornPropDraw from "../internal/wearable-geometry/WornPropDraw";

/** Constructs a cycling helmet with side holds and a crown seat. */
export namespace AutoMovieArchetypeCyclingHelmet {
  /**
   * Build a cycling helmet with its rim at model Y zero and front along `+Z`.
   *
   * The helmet is held by its sides. The `hold` faces out of the right side
   * wall (`-X`), 0.6 of the height up where the wall turns toward the crown: a
   * power grasp with the palm on the shell's outside and the fingers up the
   * wall over the dome, which lifts and carries it. The `brace` mirrors it on the left wall (`+X`), where the
   * second hand takes it to put it on with both hands. The `wear` socket faces
   * down from the inside crown, 0.02 metres below the shell top.
   *
   * @param params Optional ID and shell width, depth, height or mass admitted
   *   by the bands. The default ID is `wearable`.
   * @param seed Numeric seed for omitted values. Omit it for a 0.21 metre shell
   *   width, 0.27 metre depth and 0.15 metre height.
   * @returns The shell with a crown grasp and model-space wearing socket.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: IParams = {},
    seed?: number,
  ): AutoMovieArchetype<Affordance, Dimension> {
    const {
      builder,
      d,
    }: ReturnType<
      typeof WornPropDraw.prepare<AutoMovieArchetypeCyclingHelmet.Affordance>
    > = WornPropDraw.prepare<AutoMovieArchetypeCyclingHelmet.Affordance>(
      "helmet",
      params,
      seed,
    );
    const halfWidth: number = d.width / 2;
    const halfDepth: number = d.depth / 2;
    const crown: number = d.height - WornPropDraw.SHELL;
    const capScale: number =
      UPPER_SCALE +
      ((TOP_SCALE - UPPER_SCALE) * (crown / d.height - UPPER_RISE)) /
        (1 - UPPER_RISE);
    const sections: readonly IScaleSection[] = [
      { height: 0, scale: 1 },
      { height: LOWER_RISE * d.height, scale: LOWER_SCALE },
      { height: UPPER_RISE * d.height, scale: UPPER_SCALE },
      { height: crown, scale: capScale },
    ];
    const outer: readonly IAutoMovieVector3[][] = sections.map(outerRing);
    const inner: readonly IAutoMovieVector3[][] = sections.map(innerRing);

    // The cap seam lies on the original outer slope. Its lower face makes the
    // actual underside the wear socket touches, above the open rim and walls.
    builder.convex(
      "shell",
      [
        ...outer[outer.length - 1]!,
        ...ring(d.height, TOP_SCALE, halfWidth, halfDepth),
      ],
      undefined,
      { color: COLOR },
    );
    for (let band: number = 0; band < sections.length - 1; ++band) {
      for (let sector: number = 0; sector < SECTORS; ++sector) {
        const next: number = (sector + 1) % SECTORS;
        const corners: readonly IAutoMovieVector3[] = [
          outer[band]![sector]!,
          outer[band]![next]!,
          inner[band]![sector]!,
          inner[band]![next]!,
          outer[band + 1]![sector]!,
          outer[band + 1]![next]!,
          inner[band + 1]![sector]!,
          inner[band + 1]![next]!,
        ];
        const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          corners.reduce(
            AutoMovieEngineVector3.add,
            AutoMovieEngineVector3.create(0, 0, 0),
          ),
          1 / corners.length,
        );
        builder.convex(
          `shell-wall-${band}-${sector}`,
          corners.map(local),
          centre,
          { color: COLOR },
        );

        function local(point: IAutoMovieVector3): IAutoMovieVector3 {
          return AutoMovieEngineVector3.subtract(point, centre);
        }
      }
    }

    // A helmet is held by its sides: a hand takes one side wall with its palm
    // on the shell's outside, the fingers up over the dome and closing on it,
    // and the other hand takes the opposite wall to put it on, the shell held
    // between both palms (motorcycle and bicycle helmet manuals: LS2's, the
    // shell spread by both hands at its sides and seated on the head; an AS/NZ
    // bicycle helmet's, both hands at its sides). The `hold` is the right side
    // (-X), the one a hand takes to lift or carry it; the `brace` mirrors it on
    // the left (+X). Each sits on the outer wall `SIDE_RISE` of the height up,
    // on the band between the two rings around that height, facing out of the
    // wall, the fingers along the wall toward the crown.
    // The band the hold lies on, its rings' rises and scales.
    const [below, above]: readonly [IScaleSection, IScaleSection] =
      SIDE_RISE <= LOWER_RISE
        ? [
            { height: 0, scale: 1 },
            { height: LOWER_RISE, scale: LOWER_SCALE },
          ]
        : [
            { height: LOWER_RISE, scale: LOWER_SCALE },
            { height: UPPER_RISE, scale: UPPER_SCALE },
          ];
    for (const [id, sign] of [
      ["hold", -1],
      ["brace", 1],
    ] as const) {
      const rise: number = SIDE_RISE * d.height;
      const scale: number =
        below.scale +
        ((above.scale - below.scale) * (SIDE_RISE - below.height)) /
          (above.height - below.height);
      // Up the wall along its band, toward the crown.
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: -sign * (below.scale - above.scale) * halfWidth,
        y: (above.height - below.height) * d.height,
        z: 0,
      });
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          { x: sign * scale * halfWidth, y: rise, z: 0 },
          // Out of the wall: the along direction turned a quarter outward.
          { x: sign * along.y, y: -sign * along.x, z: 0 },
          along,
        ),
        extent: null,
        grip: "power",
        aperture: WornPropDraw.SHELL,
      });
    }
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        { x: 0, y: crown, z: 0 },
        { x: 0, y: -1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ),
      extent: null,
    });
    return builder.build(d.mass);

    function outerRing(section: IScaleSection): IAutoMovieVector3[] {
      return ring(section.height, section.scale, halfWidth, halfDepth);
    }

    // Both rings at a section follow the same rays. Adjacent wall cells then
    // share faces, keeping the cavity open without overlapping solid volumes.
    function innerRing(section: IScaleSection): IAutoMovieVector3[] {
      return ring(
        section.height,
        section.scale - WornPropDraw.SHELL / halfWidth,
        halfWidth,
        halfDepth,
      );
    }
  }

  /** The optional scene ID and any fixed shell dimension or mass. */
  export type IParams = Pick<
    WornPropDraw.IParams,
    "id" | "width" | "depth" | "height" | "mass"
  >;

  /** Side `hold` and `brace`, and the downward crown `wear` socket. */
  export type Affordance = "hold" | "brace" | "wear";

  /**
   * Shell width along X, front-to-back depth along Z and height along Y in
   * metres. Mass is in kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";
}

interface IScaleSection {
  height: number;
  scale: number;
}

const SECTORS: number = 12;

/*
 * How far up the side wall a side hold's palm sits, a share of the shell's
 * height (provisional: on the upper band, where the wall turns toward the
 * crown, so the palm faces out and up and the fingers reach over the dome).
 */
const SIDE_RISE: number = 0.6;

const LOWER_RISE: number = 0.55;

const LOWER_SCALE: number = 0.86;

const UPPER_RISE: number = 0.85;

const UPPER_SCALE: number = 0.55;

const TOP_SCALE: number = 0.12;

const COLOR: string = "#d33f2f";

function ring(
  height: number,
  scale: number,
  halfWidth: number,
  halfDepth: number,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let sector: number = 0; sector < SECTORS; ++sector) {
    const angle: number = (2 * Math.PI * sector) / SECTORS;
    points.push({
      x: Math.cos(angle) * scale * halfWidth,
      y: height,
      z: Math.sin(angle) * scale * halfDepth,
    });
  }
  return points;
}
