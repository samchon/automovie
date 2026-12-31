import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSpacecraft } from "../../../../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { PART_FRAMES } from "../PART_FRAMES";
import { product } from "../mechanism/product";
import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = AutoMovieArchetypeSpacecraft.DrawnDimension | "noseRun" | "taper" | "cheek" | "angle";

/** Declare a fictional spacecraft with a hollow cabin, a rear hatch and a crew station. */
export function declareSpacecraftPart(
  params: AutoMovieArchetypeSpacecraft.IPartParams = {},
): IAutoMoviePartAssembly {
  const { walkway = true, engines = false, build: stated, drawings, ...sizes } = params;
  const { walkwayLength, ...hull } = AutoMovieArchetypeSpacecraft.BANDS;
  const build: AutoMovieArchetypeSpacecraft.IBuild = { ...AutoMovieArchetypeSpacecraft.BUILD, ...stated };
  return declareDrawnPart<Dimension>(
    {
      family: "spacecraft",
      units: {
        length: "m",
        width: "m",
        cabinHeight: "m",
        hatchWidth: "m",
        hatchHeight: "m",
        walkwayLength: "m",
        noseRun: "m",
        taper: "m",
        cheek: "m",
        angle: "degrees",
      },
      laws: {
        noseRun: { operator: "*", left: build.nose.length, right: { dimension: "length" } },
        taper: { operator: "*", left: { operator: "*", left: 0.5, right: { operator: "-", left: 1, right: build.nose.width } }, right: { dimension: "width" } },
        cheek: { type: "distance", offsets: ["noseRun", "taper"] },
        angle: { type: "inclination", rise: "taper", run: "noseRun" },
      },
      bands: { ...hull, ...(walkway ? { walkwayLength } : {}) },
    },
    sizes,
    (size) => craft(size, build, { walkway, engines }, drawings),
  );
}

const SIDES = [
  ["port", 1],
  ["starboard", -1],
] as const;

function craft(
  size: Readonly<Record<Dimension, PartMeasure>>,
  build: AutoMovieArchetypeSpacecraft.IBuild,
  options: Readonly<{ walkway: boolean; engines: boolean }>,
  drawings: AutoMovieArchetypeSpacecraft.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { skin, nose: snout, hatch, handrail, grip, seat, console: desk, controls, engine } = build;
  const { length, cabinHeight, hatchWidth, hatchHeight, walkwayLength } = size;
  const half = times(0.5, size.width);
  const inside = minus(half, skin);
  const stern = times(-0.5, length);
  const bow = times(0.5, length);
  const cabin = minus(length, size.noseRun);
  const shoulder = plus(stern, cabin);
  const mouth = times(0.5, hatchWidth);
  const tip = minus(half, size.taper);
  const sill = times(snout.sill, cabinHeight);
  const pane = plus(sill, times(snout.windscreen, cabinHeight));
  // The furniture keeps the line from the hatch to the crew station clear.
  const station = minus(half, seat.fromSide);
  const brow = minus(shoulder, seat.behindNose);

  const shell: Record<string, IPartSolid> = {};
  const sites: Record<string, IPartContact> = {};
  for (const [side, sign] of SIDES) {
    shell[`${side}Wall`] = boxSolid(
      "aluminium",
      [skin, cabinHeight, cabin],
      [
        times(sign, minus(half, times(0.5, skin))),
        times(0.5, cabinHeight),
        times(0.5, plus(stern, shoulder)),
      ],
    );
    shell[`${side}Jamb`] = boxSolid(
      "aluminium",
      [minus(inside, mouth), cabinHeight, skin],
      [product(times(0.5, sign), plus(inside, mouth)), times(0.5, cabinHeight), plus(stern, times(0.5, skin))],
    );
    // The cheek runs from the cabin's side to the narrower windscreen.
    shell[`${side}Cheek`] = boxSolid(
      "aluminium",
      [
        skin,
        cabinHeight,
        size.cheek,
      ],
      [
        product(times(0.5, sign), minus(plus(half, tip), skin)),
        times(0.5, cabinHeight),
        times(0.5, plus(shoulder, bow)),
      ],
      {
        turn: tilted("y", times(-sign, size.angle)),
      },
    );
    if (options.engines)
      shell[`${side}Engine`] = {
        material: "aluminium",
        // Its bell stands on the middle of the jamb, clear of the open hatch.
        at: [product(times(0.5, sign), plus(inside, mouth)), engine.height, stern],
        turn: facing("-z"),
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: engine.throat, inner: minus(engine.throat, engine.wall) },
            { y: engine.length, outer: engine.mouth, inner: minus(engine.mouth, engine.wall) },
          ],
        },
      };
  }
  for (const [name, setback] of [
    ["aftHandrail", handrail.aft],
    ["forwardHandrail", handrail.forward],
  ] as const) {
    const x = plus(times(-1, inside), handrail.standoff);
    const z = plus(stern, setback);
    shell[name] = tubeSolid(
      "steel",
      [grip, 0],
      handrail.length,
      [x, handrail.height, minus(z, times(0.5, handrail.length))],
      { turn: facing("+z") },
    );
    for (const [end, way] of [
      ["Aft", -1],
      ["Fore", 1],
    ] as const)
      shell[`${name}${end}`] = boxSolid(
        "steel",
        [handrail.standoff, times(2, grip), times(2, grip)],
        [
          minus(x, times(0.5, handrail.standoff)),
          handrail.height,
          plus(z, product(times(0.5, way), handrail.length)),
        ],
      );
    sites[name] = gripContact(
      handrail.length,
      grip,
      [x, handrail.height, z],
      facing("+x", "+z"),
    );
  }

  /** An upright control on the console, seen from its foot. */
  const foot = (aside: PartMeasure): PartPoint => [
    plus(station, aside),
    desk.height,
    plus(shoulder, minus(desk.ahead, controls.aft)),
  ];
  const neck: PartMeasure = minus(controls.length, controls.grip);
  const handled = (name: string, at: PartPoint): Pick<IPartMember, "solids" | "sites"> => ({
    solids: {
      stem: tubeSolid("steel", [times(0.5, controls.radius), 0], neck, at),
      grip: tubeSolid("rubber", [controls.radius, 0], controls.grip, [
        at[0],
        plus(at[1], neck),
        at[2],
      ]),
    },
    sites: {
      [name]: gripContact(
        controls.grip,
        controls.radius,
        [at[0], plus(at[1], plus(neck, times(0.5, controls.grip))), at[2]],
        facing("-z", "+y"),
      ),
    },
  });
  // The seated crew faces the nose, so the right hand lies toward starboard.
  const stick: PartPoint = foot(times(-0.5, controls.apart));
  const lever: PartPoint = foot(times(0.5, controls.apart));
  const held: PartPoint = [
    minus(mouth, hatch.gripInset),
    hatch.gripHeight,
    minus(stern, plus(skin, times(2, grip))),
  ];

  return declareMechanismPart({
    base: { at: [0, 0, 0] },
    members: {
      body: {
        solids: {
          deck: blockSolid(
            "aluminium",
            [times(-1, half), times(-1, skin), stern],
            [half, 0, shoulder],
          ),
          roof: blockSolid(
            "aluminium",
            [times(-1, half), cabinHeight, stern],
            [half, plus(cabinHeight, skin), shoulder],
          ),
          lintel: blockSolid(
            "aluminium",
            [times(-1, mouth), hatchHeight, stern],
            [mouth, cabinHeight, plus(stern, skin)],
          ),
          noseDeck: blockSolid(
            "aluminium",
            [times(-1, tip), times(-1, skin), shoulder],
            [tip, 0, bow],
          ),
          noseRoof: blockSolid(
            "aluminium",
            [times(-1, tip), cabinHeight, shoulder],
            [tip, plus(cabinHeight, skin), bow],
          ),
          noseSill: blockSolid(
            "aluminium",
            [times(-1, tip), 0, minus(bow, skin)],
            [tip, sill, bow],
          ),
          windscreen: blockSolid(
            "acrylic",
            [times(-1, tip), sill, minus(bow, skin)],
            [tip, pane, bow],
            CLEAR_PANE,
          ),
          noseBrow: blockSolid(
            "aluminium",
            [times(-1, tip), pane, minus(bow, skin)],
            [tip, cabinHeight, bow],
          ),
          seatPan: boxSolid(
            "polyurethaneFoam",
            [seat.width, skin, seat.depth],
            [station, minus(seat.height, times(0.5, skin)), minus(brow, times(0.5, seat.depth))],
          ),
          seatBase: boxSolid(
            "aluminium",
            [seat.base, minus(seat.height, skin), seat.base],
            [station, times(0.5, minus(seat.height, skin)), minus(brow, times(0.5, seat.depth))],
          ),
          seatBack: boxSolid(
            "polyurethaneFoam",
            [seat.width, seat.back, skin],
            [station, plus(seat.height, times(0.5, seat.back)), minus(brow, minus(seat.depth, times(0.5, skin)))],
          ),
          consoleTop: boxSolid(
            "aluminium",
            [desk.width, skin, desk.depth],
            [station, minus(desk.height, times(0.5, skin)), plus(shoulder, desk.ahead)],
          ),
          consoleBase: boxSolid(
            "aluminium",
            [desk.base, minus(desk.height, skin), desk.base],
            [station, times(0.5, minus(desk.height, skin)), plus(shoulder, desk.ahead)],
          ),
          ...(options.walkway
            ? {
                walkway: blockSolid(
                  "aluminium",
                  [times(-1, mouth), times(-1, skin), minus(stern, walkwayLength)],
                  [mouth, 0, stern],
                ),
              }
            : {}),
          ...shell,
        },
        sites: {
          ...sites,
          cabinTop: padContact(
            [hatchWidth, cabin],
            [0, 0, times(0.5, plus(stern, shoulder))],
            PART_FRAMES.IDENTITY,
          ),
          boardingMouth: {
            at: [0, 0, stern],
            turn: PART_FRAMES.IDENTITY,
            surface: { type: "rectangle", width: hatchWidth, depth: skin },
            width: hatchWidth,
            height: hatchHeight,
          },
          crewSeat: seatContact([seat.width, seat.depth], [station, seat.height, brow]),
          controlConsole: padContact(
            [desk.width, desk.depth],
            [station, desk.height, plus(shoulder, desk.ahead)],
            PART_FRAMES.IDENTITY,
          ),
          ...(options.walkway
            ? {
                boardingWalkway: padContact(
                  [hatchWidth, walkwayLength],
                  [0, 0, minus(stern, times(0.5, walkwayLength))],
                  PART_FRAMES.IDENTITY,
                ),
              }
            : {}),
        },
      },
      // The leaf closes on the wall's outer face, so it swings clear of the jambs.
      boardingHatch: {
        joint: {
          type: "hinge",
          at: [times(-1, mouth), times(0.5, hatchHeight), stern],
          turn: PART_FRAMES.IDENTITY,
          range: [0, hatch.swing],
        },
        solids: {
          leaf: blockSolid(
            "aluminium",
            [times(-1, mouth), 0, minus(stern, skin)],
            [mouth, hatchHeight, stern],
          ),
          grip: tubeSolid("steel", [grip, 0], hatch.grip, [
            held[0],
            minus(hatch.gripHeight, times(0.5, hatch.grip)),
            held[2],
          ]),
          ...Object.fromEntries(
            [-1, 1].map((end): [string, IPartSolid] => [
              end === 1 ? "upperBracket" : "lowerBracket",
              boxSolid(
                "steel",
                [times(2, grip), times(2, grip), times(2, grip)],
                [held[0], plus(hatch.gripHeight, product(times(0.5, end), hatch.grip)), minus(stern, plus(skin, grip))],
              ),
            ]),
          ),
        },
        sites: { boardingGrip: gripContact(hatch.grip, grip, held, facing("-z", "+y")) },
        ports: { hatchEdge: { at: [mouth, 0, stern] } },
      },
      attitudePitch: {
        joint: {
          type: "hinge",
          at: stick,
          turn: facing("+x"),
          range: [times(-1, controls.tilt), controls.tilt],
        },
      },
      attitudeRoll: {
        on: "attitudePitch",
        joint: {
          type: "hinge",
          at: stick,
          turn: facing("-z"),
          range: [times(-1, controls.tilt), controls.tilt],
        },
        ...handled("attitudeGrip", stick),
      },
      thrust: {
        joint: {
          type: "slide",
          at: lever,
          turn: facing("+z"),
          range: [times(-1, controls.slide), controls.slide],
        },
        ...handled("thrustGrip", lever),
      },
    },
    drawings,
  });
}
