import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

/**
 * A washer's visible and physical loading aperture and drum.
 *
 * The 65 litre drum and 160 degree door are the Bosch WAN28255GB's. Its drawing
 * does not give the porthole diameter. Use the related WAN282X0GB's 300 mm
 * porthole as an estimate. The polygonal drum width and lip depth are proxy
 * construction estimates. A flat bottom chord gives a folded bundle an support.
 * The back remains solid.
 *
 * Sources:
 * https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf and
 * https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf.
 * Parameter builder: The empty appliance enclosure.
 * Parameter width: Outside width, metres.
 * Parameter height: Outside height, metres.
 * Parameter front: The body plane behind the closed door, metres from the back.
 * Parameter centre: The door center height, metres.
 */
export function WasherDrum(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeAppliance.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >,
  width: number,
  height: number,
  front: number,
  centre: number,
): void {
  const drumFront: number = front - LIP_DEPTH;
  const area: number =
    (DRUM_SIDES * DRUM_RADIUS ** 2 * Math.sin(TURN / DRUM_SIDES)) / 2;
  const drumBack: number = drumFront - DRUM_VOLUME / area;
  const drumBottom: number =
    centre - DRUM_RADIUS * Math.cos(Math.PI / DRUM_SIDES);

  builder.box(
    "body-back",
    AutoMovieEngineVector3.create(width, height, drumBack),
    AutoMovieEngineVector3.create(0, height / 2, drumBack / 2),
    {
      color: "#e9eae6",
    },
  );
  shell(builder, "drum", {
    centre,
    width,
    height,
    radius: DRUM_RADIUS,
    sides: DRUM_SIDES,
    back: drumBack,
    front: drumFront,
    color: "#b9bcc0",
  });
  shell(builder, "lip", {
    centre,
    width,
    height,
    radius: LIP_RADIUS,
    sides: LIP_SIDES,
    back: drumFront,
    front,
    color: "#e9eae6",
  });

  const span: number = 2 * LIP_RADIUS * Math.cos(Math.PI / LIP_SIDES);
  builder.affordance({
    id: "drumAperture",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, centre, front),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: span,
    height: span,
  });

  // The stops lie on the port's axis: the opening in the body's front plane,
  // then the drum's front behind the lip, and the drum floor's front edge
  // below it, where a load comes to rest. How far past that edge the load
  // lies, and how the hand comes to the opening, are the loading law's
  // (`putDownAperture`), from the load and within its loader's reach.
  for (const [id, x, y, z] of [
    ["loadOpening", 0, centre, front],
    ["drumEntry", 0, centre, drumFront],
    ["drumSeat", 0, drumBottom, drumFront],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(x, y, z),
      ),
      extent: null,
    });
}

/**
 * One cross section of the elastomer opening or the drum, in metres.
 */
interface ISection {
  /**
   * Vertical center of the section.
   */
  centre: number;
  /**
   * Outside width and height of the appliance.
   */
  width: number;
  height: number;
  /**
   * Circumradius and side count of the unobstructed polygon.
   */
  radius: number;
  sides: number;
  /**
   * Back and front planes of this section.
   */
  back: number;
  front: number;
  /**
   * Color of the solid material around the opening.
   */
  color: string;
}

/**
 * Where one angular ray meets the cavity and the outside of the body, metres.
 */
interface IDrumStation {
  /**
   * The ray's point on the polygonal cavity.
   */
  interior: IAutoMovieVector3;

  /**
   * The ray's point on the rectangular outside.
   */
  exterior: IAutoMovieVector3;
}

/**
 * Keep angular stations in one turn.
 */
const TURN: number = 2 * Math.PI;

/**
 * The maker's drum volume, in cubic metres.
 */
const DRUM_VOLUME: number = 0.065;

/**
 * The drum polygon's circumradius, metres; a coarse construction estimate.
 */
const DRUM_RADIUS: number = 0.22;

/**
 * The drum polygon's side count; a coarse construction estimate.
 */
const DRUM_SIDES: number = 8;

/**
 * The rubber lip's depth, metres; a coarse construction estimate.
 */
const LIP_DEPTH: number = 0.03;

/**
 * The rubber lip polygon's circumradius, metres, near the 300 mm porthole.
 */
const LIP_RADIUS: number = 0.15;

/**
 * The rubber lip polygon's side count; a coarse construction estimate.
 */
const LIP_SIDES: number = 12;

/**
 * Extrude one rectangular surround from exactly shared cross-section vertices.
 */
function shell(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeAppliance.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >,
  id: string,
  section: ISection,
): void {
  const { centre, width, height, radius, sides, back, front, color }: ISection =
    section;
  const step: number = TURN / sides;
  const apothem: number = radius * Math.cos(step / 2);
  const half: number = width / 2;
  const top: number = height - centre;

  // Include both polygons' corner rays so each pair lies on one edge of
  // each boundary. The resulting quadrilateral cells share their faces.
  const angles: number[] = [
    ...Array.from(
      { length: sides },
      (_: unknown, index: number): number => (index + 0.5) * step,
    ),
    Math.atan2(top, half),
    Math.atan2(top, -half),
    TURN + Math.atan2(-centre, -half),
    TURN + Math.atan2(-centre, half),
  ].sort((a: number, b: number): number => a - b);
  const stations: IDrumStation[] = angles.map((angle: number): IDrumStation => {
    const x: number = Math.cos(angle);
    const y: number = Math.sin(angle);
    const inner: number =
      apothem / Math.cos(angle - Math.round(angle / step) * step);
    const outer: number = Math.min(
      half / Math.abs(x),
      y >= 0 ? top / y : -centre / y,
    );
    return {
      interior: AutoMovieEngineVector3.create(inner * x, centre + inner * y, 0),
      exterior: AutoMovieEngineVector3.create(outer * x, centre + outer * y, 0),
    };
  });
  for (const [index, current] of stations.entries()) {
    const next: IDrumStation = stations[(index + 1) % stations.length]!;
    const perimeter: readonly IAutoMovieVector3[] = [
      current.interior,
      current.exterior,
      next.exterior,
      next.interior,
    ];
    const corners: IAutoMovieVector3[] = [back, front].flatMap(
      (z: number): IAutoMovieVector3[] =>
        perimeter.map(
          (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point, z }),
        ),
    );
    builder.convex(`${id}-${index + 1}`, corners, undefined, { color });
  }
}
