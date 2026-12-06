import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import { WASHER_DRUM_RADIUS as DRUM_RADIUS } from "./WASHER_DRUM_RADIUS";
import { WASHER_DRUM_SIDES as DRUM_SIDES } from "./WASHER_DRUM_SIDES";
import { WASHER_DRUM_VOLUME as DRUM_VOLUME } from "./WASHER_DRUM_VOLUME";
import { WASHER_LIP_DEPTH as LIP_DEPTH } from "./WASHER_LIP_DEPTH";
import { WASHER_LIP_RADIUS as LIP_RADIUS } from "./WASHER_LIP_RADIUS";
import { WASHER_LIP_SIDES as LIP_SIDES } from "./WASHER_LIP_SIDES";
import { washerDrumShell as shell } from "./washerDrumShell";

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
 *
 * @param builder The empty appliance enclosure.
 * @param width Outside width, metres.
 * @param height Outside height, metres.
 * @param front The body plane behind the closed door, metres from the back.
 * @param centre The door center height, metres.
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
    (DRUM_SIDES * DRUM_RADIUS ** 2 * Math.sin((2 * Math.PI) / DRUM_SIDES)) / 2;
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

