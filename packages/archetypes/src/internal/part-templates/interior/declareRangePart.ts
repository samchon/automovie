import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRange } from "../../../models/architecture/interior/AutoMovieArchetypeRange";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barPull } from "../mechanism/barPull";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turnedKnob } from "./turnedKnob";

type Dimension = Exclude<AutoMovieArchetypeRange.Dimension, "mass">;

/**
 * Declare a range with its back at `Z = 0`: a hob with its zones over a hollow oven whose door
 * drops open.
 */
export function declareRangePart(params: AutoMovieArchetypeRange.IPartParams = {}): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const { plinth, fascia, door, wall, gap, swing, rack, handle, knob, ring, zones } = {
    ...AutoMovieArchetypeRange.BUILD,
    ...own,
  };
  const { height, width, depth } = sized<Dimension>(middled<AutoMovieArchetypeRange.Dimension>(AutoMovieArchetypeRange.BANDS), stated);
  const x: PartMeasure = times(0.5, width);
  const inner: PartMeasure = minus(x, wall);
  const body: PartMeasure = minus(depth, door);
  const floor = plus(plinth, wall);
  const rackTop = plus(floor, rack.height);
  const under: PartMeasure = minus(height, fascia);
  const clear: PartMeasure = minus(body, wall);
  const middle: PartMeasure = plus(wall, times(0.5, clear));
  const leaf: PartMeasure = minus(under, gap);
  const steel = (low: PartPoint, high: PartPoint, kg: number): IPartSolid =>
    blockSolid("steel", low, high, heft(kg));
  const pull = barPull(
    "steel",
    [0, minus(leaf, handle.drop), depth],
    "x",
    {
      length: handle.length,
      diameter: times(2, handle.radius),
      clearance: minus(handle.reach, handle.radius),
    },
    heft(0.1),
  );

  const rings: Record<string, IPartSolid> = {};
  const places: Record<string, IPartContact> = {};
  const knobs: Record<string, IPartMember> = {};
  zones.forEach((zone, index) => {
    const at: PartPoint = [
      times(zone.x, width),
      height,
      plus(times(0.5, body), times(zone.z, body)),
    ];
    places[`zone${index + 1}`] = roundContact(times(0.5, zone.diameter), at, facing("+y"));
    // The print of a zone lies on the hob.
    rings[`zoneRing${index + 1}`] = tubeSolid(
      "glass",
      [times(0.5, zone.diameter), minus(times(0.5, zone.diameter), ring)],
      PRINT,
      at,
      { weight: { type: "drawing" }, opacity: 1 },
    );
    const name: string = `knob${index + 1}`;
    knobs[name] = turnedKnob(
      name,
      [times(zone.knob, width), minus(height, times(0.5, fascia)), depth],
      knob,
      [0, knob.turn],
    );
  });
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          base: steel([times(-1, x), 0, 0], [x, floor, body], 8),
          sideRight: steel([times(-1, x), floor, 0], [times(-1, inner), under, body], 7),
          sideLeft: steel([inner, floor, 0], [x, under, body], 7),
          back: steel([times(-1, inner), floor, 0], [inner, under, wall], 7),
          hob: steel([times(-1, x), under, 0], [x, height, body], 15),
          rack: steel(
            [times(-1, inner), minus(rackTop, rack.thickness), wall],
            [inner, rackTop, body],
            1.5,
          ),
          fascia: steel([times(-1, x), under, body], [x, height, depth], 3),
          plinth: steel([times(-1, x), 0, body], [x, plinth, depth], 2),
          ...rings,
        },
        sites: {
          top: padContact([width, body], [0, height, times(0.5, body)], facing("+y")),
          oven: {
            ...padContact([times(2, inner), clear], [0, floor, middle], facing("+y")),
            height: minus(under, floor),
          },
          rack: padContact(
            [times(2, inner), clear],
            [0, rackTop, middle],
            facing("+y"),
          ),
          ...places,
        },
      },
      ovenDoor: {
        joint: {
          type: "hinge",
          at: [0, plinth, depth],
          turn: facing("+x", "+y"),
          range: [0, swing],
        },
        solids: {
          leaf: blockSolid("glass", [times(-1, x), plinth, body], [x, leaf, depth], heft(12)),
          ...pull.solids,
        },
        sites: { ovenGrip: pull.site },
      },
      ...knobs,
    },
    totalKg: mass ?? middling(AutoMovieArchetypeRange.BANDS.mass!),
    drawings,
  });
}

/** Thickness of a printed ring, metres. */
const PRINT = 0.0002;
