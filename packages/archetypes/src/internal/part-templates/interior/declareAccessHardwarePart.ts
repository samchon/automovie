import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeAccessHardware } from "../../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { keyBladeOutline } from "../../device-parts/keyBladeOutline";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { padContact } from "../mechanism/padContact";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { holedSlab } from "./holedSlab";
import { pressedKey } from "./pressedKey";

/** Declare a key or a card that lies on height zero, or a keypad or a bell on the wall at `Z = 0`. */
export function declareAccessHardwarePart(params: AutoMovieArchetypeAccessHardware.IPartParams): IAutoMoviePartAssembly {
  switch (params.kind) {
    case "key":
      return key(params);
    case "keycard":
      return keycard(params);
    case "accessKeypad":
      return keypad(params);
    case "doorbell":
      return doorbell(params);
  }
}

/** A flat key along `+X` about the middle of its bow, with the blade cut to its stated outline. */
function key(params: AutoMovieArchetypeAccessHardware.IKeyPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, mass = AutoMovieArchetypeAccessHardware.REFERENCE.key.mass, build, drawings, ...stated } = params;
  const { bowHole, bowHolePlace, gripPlace, blade } = { ...AutoMovieArchetypeAccessHardware.BUILD, ...build };
  const { bowSize, bladeLength, bladeWidth, keyThickness } = sized<
    Exclude<keyof typeof AutoMovieArchetypeAccessHardware.REFERENCE.key, "mass">
  >(AutoMovieArchetypeAccessHardware.REFERENCE.key, stated);
  const bow: PartMeasure = times(0.5, bowSize);
  const middle: PartMeasure = times(0.5, keyThickness);
  const along = (share: number): PartMeasure => plus(bow, times(share, bladeLength));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...holedSlab(
            "brass",
            "bow",
            [times(-1, bow), 0, times(-1, bow)],
            [bow, keyThickness, bow],
            {
              x: [
                times(minus(0, bowHolePlace, bowHole), bowSize),
                times(minus(bowHole, bowHolePlace), bowSize),
              ],
              z: [times(-1, times(bowHole, bowSize)), times(bowHole, bowSize)],
            },
            heft(1.3),
          ),
          blade: {
            material: "brass",
            shape: {
              type: "extrusion",
              outer: keyBladeOutline(bladeLength, bladeWidth, blade),
              depth: keyThickness,
            },
            at: [bow, middle, 0],
            turn: facing("+z"),
            ...heft(3),
          },
        },
        sites: {
          bowGrip: padContact(
            [bow, bowSize],
            [times(gripPlace, bowSize), keyThickness, 0],
            facing("+y"),
          ),
          bladeAxis: edgeContact(bladeLength, [along(0.5), middle, 0], facing("+y")),
          tip: pointContact([along(1), middle, 0], facing("+x")),
        },
      },
    },
    totalKg: mass,
    drawings,
  });
}

/** A card with square corners, its long side along `+X`. */
function keycard(params: AutoMovieArchetypeAccessHardware.IKeycardPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, mass = AutoMovieArchetypeAccessHardware.REFERENCE.keycard.mass, build, drawings, ...stated } = params;
  const { cardPinch, cardTap } = { ...AutoMovieArchetypeAccessHardware.BUILD, ...build };
  const { cardWidth, cardHeight, cardThickness } = sized<
    Exclude<keyof typeof AutoMovieArchetypeAccessHardware.REFERENCE.keycard, "mass">
  >(AutoMovieArchetypeAccessHardware.REFERENCE.keycard, stated);
  const middle: PartMeasure = times(0.5, cardThickness);
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          card: boxSolid("pvc", [cardWidth, cardThickness, cardHeight], [0, middle, 0], heft(1)),
        },
        sites: {
          pinch: edgeContact(
            times(cardPinch, cardHeight),
            [times(-0.5, cardWidth), middle, 0],
            facing("-x"),
          ),
          tapFace: padContact(
            [times(0.5, cardWidth), cardHeight],
            [times(cardTap, cardWidth), cardThickness, 0],
            facing("+y"),
          ),
        },
      },
    },
    totalKg: mass,
    drawings,
  });
}

/** The keys by column and row about the middle of the plate; the left of a person is `-X`. */
const KEYS = [
  ["keys1", -1, 1],
  ["keys2", 0, 1],
  ["keys3", 1, 1],
  ["keys4", -1, 0],
  ["keys5", 0, 0],
  ["keys6", 1, 0],
  ["keys7", -1, -1],
  ["keys8", 0, -1],
  ["keys9", 1, -1],
  ["keys0", 0, -2],
  ["enterKey", 1, -2],
] as const;

/** A plate with a card reader above its keys. */
function keypad(params: AutoMovieArchetypeAccessHardware.IKeypadPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = AutoMovieArchetypeAccessHardware.REFERENCE.accessKeypad.mass,
    build,
    drawings,
    ...stated
  } = params;
  const { keyHeight, readerWidth, readerHeight } = { ...AutoMovieArchetypeAccessHardware.BUILD, ...build };
  const { plateWidth, plateHeight, plateDepth, keySize, keyPitch, travel } = sized<
    Exclude<keyof typeof AutoMovieArchetypeAccessHardware.REFERENCE.accessKeypad, "mass">
  >(AutoMovieArchetypeAccessHardware.REFERENCE.accessKeypad, stated);
  const reader = [times(readerWidth, plateWidth), keySize] as const;
  const depth: PartMeasure = times(readerHeight, keySize);
  const above: PartMeasure = times(2, keyPitch);
  const keys: Record<string, IPartMember> = {};
  for (const [name, column, row] of KEYS)
    keys[name] = pressedKey(
      name,
      [keySize, keySize],
      [times(column, keyPitch), times(row, keyPitch), plateDepth],
      times(keyHeight, keySize),
      travel,
    );
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          plate: wallPlate(plateWidth, plateHeight, plateDepth, 0.2),
          reader: boxSolid(
            "abs",
            [...reader, depth],
            [0, above, plus(plateDepth, times(0.5, depth))],
            heft(0.01),
          ),
        },
        sites: {
          cardZone: padContact(reader, [0, above, plus(plateDepth, depth)], facing("+z")),
          mountPlane: wallFace(plateWidth, plateHeight),
        },
      },
      ...keys,
    },
    totalKg: mass,
    drawings,
  });
}

/** A round button in a collar on a plate. */
function doorbell(params: AutoMovieArchetypeAccessHardware.IDoorbellPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, mass = AutoMovieArchetypeAccessHardware.REFERENCE.doorbell.mass, build, drawings, ...stated } = params;
  const { collarOuter, collarInner, collarHeight } = { ...AutoMovieArchetypeAccessHardware.BUILD, ...build };
  const { plateWidth, plateHeight, plateDepth, buttonDiameter, buttonDepth, travel } = sized<
    Exclude<keyof typeof AutoMovieArchetypeAccessHardware.REFERENCE.doorbell, "mass">
  >(AutoMovieArchetypeAccessHardware.REFERENCE.doorbell, stated);
  const radius: PartMeasure = times(0.5, buttonDiameter);
  const root: PartPoint = [0, 0, plateDepth];
  const face: PartPoint = [0, 0, plus(plateDepth, buttonDepth)];
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          plate: wallPlate(plateWidth, plateHeight, plateDepth, 0.07),
          collar: tubeSolid(
            "abs",
            [times(collarOuter, radius), times(collarInner, radius)],
            times(collarHeight, buttonDepth),
            root,
            { turn: facing("+z"), ...heft(0.003) },
          ),
        },
        sites: { mountPlane: wallFace(plateWidth, plateHeight) },
      },
      button: {
        joint: { type: "slide", at: face, turn: facing("-z"), range: [0, travel] },
        solids: {
          cap: tubeSolid("abs", [radius, 0], buttonDepth, root, {
            turn: facing("+z"),
            ...heft(0.007),
          }),
        },
        sites: { buttonFace: roundContact(radius, face, facing("+z")) },
      },
    },
    totalKg: mass,
    drawings,
  });
}

/** A plate whose back lies on the wall. */
function wallPlate(
  width: PartMeasure,
  height: PartMeasure,
  depth: PartMeasure,
  share: number,
): IPartSolid {
  return boxSolid("abs", [width, height, depth], [0, 0, times(0.5, depth)], heft(share));
}

/** The back of such a plate. */
function wallFace(width: PartMeasure, height: PartMeasure): IPartContact {
  return padContact([width, height], [0, 0, 0], facing("-z"));
}
