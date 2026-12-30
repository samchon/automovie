import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { DRUM_KIT_BUILD } from "../drum-kit/DRUM_KIT_BUILD";
import { drumKitDress } from "../drum-kit/drumKitDress";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ellipsePoint } from "../object-parts/ellipsePoint";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { drumPieces } from "./drumPieces";
import { standLegs } from "./standLegs";

type Measure = IObjectPart.Measure;
type Pieces = Record<string, IObjectPart.IPiece>;

const { plus, less, times } = MEASURE;

/**
 * Estimated densities of a drum as it is declared: birch plies, films drawn far thicker than
 * they are, and rings that stand for pressed steel flanges, kg/m³.
 */
const DRUM = { shell: 680, skin: 30, hoop: 1200 } as const;

/**
 * Columns and legs: steel tubes, declared as full rods, kg/m³. With this density the reference
 * kit has its reference mass.
 */
const TUBES = { matter: "steel", kgPerM3: 1420 } as const;

/** Cymbals: bronze about a fifth as thick as the declared discs, an estimate, kg/m³. */
const BRONZE = { matter: "steel", kgPerM3: 1800 } as const;

/** The seat: foam on a wooden board under leather, an estimate, kg/m³. */
const SEAT = { matter: "leather", kgPerM3: 250 } as const;

const SOLID = { matter: "steel" } as const;

/** A seated kit for a right-handed drummer who faces `+Z`, the batter head at `Z` zero. */
export function declareDrumKitPart(
  params: AutoMovieArchetypeDrumKit.IPartParams,
  reference: typeof AutoMovieArchetypeDrumKit.REFERENCE,
): IAutoMoviePartAssembly {
  const fixed: Record<string, IObjectPart.IPlaced> = {};
  const { size, kg } = ownSizes(reference, params, Object.values(params.build ?? {}));
  const { beater, cymbal, drum, pedal, legs, spurs, stand, feet, headings, seat }: AutoMovieArchetypeDrumKit.IBuild =
    { ...DRUM_KIT_BUILD, ...params.build };
  const { throneHeight, throneDiameter, bassDiameter, bassDepth } = size;
  const { snareDiameter, tomDiameter, floorTomDiameter } = size;
  const { hiHatDiameter, hiHatHeight, cymbalDiameter, standDiameter, standSpread } = size;
  const { pedalLength, pedalHeight } = size;
  const { pedalTravel: travel, hiHatGap } = size;
  /** Way of the upper hi-hat for one degree of its pedal, so that the whole press shuts it. */
  const press: Measure = { operator: "/", left: hiHatGap, right: travel };
  const gap: Measure = times(press, travel);

  const pole: Measure = times(0.5, standDiameter);
  const spike: Measure = times(stand.spike, pole);
  const bore: Measure = times(stand.bore, pole);
  const leg: Measure = times(stand.leg, pole);
  const felt: Measure = times(stand.felt, standDiameter);
  const behind = (distance: Measure): Measure => times(-1, distance);

  /** An upright rod over a place of the floor. */
  const upright = (
    radius: Measure,
    [x, z]: Place,
    from: Measure,
    to: Measure,
    more: Omit<Parameters<typeof rodPiece>[2], "at" | "turn">,
  ): IObjectPart.IPiece =>
    rodPiece(radius, less(to, from), { ...more, at: [x, times(0.5, plus(from, to)), z] });
  /** A column on three legs that leave it as high as they reach out. */
  const standing = (
    name: string,
    at: Place,
    from: Measure,
    to: Measure,
    reach: Measure,
    turns: AutoMovieArchetypeDrumKit.Legs,
    inner?: Measure,
  ): Pieces => ({
    [name]: upright(pole, at, from, to, { ...TUBES, bore: inner }),
    ...standLegs(fixed, name, { at, joint: reach, reach, radius: leg, headings: turns, tube: TUBES }),
  });

  // The laid drum rests on its hoops, and each other drum hangs under its head's height.
  const snareAt: Place = [size.snareSide, behind(size.snareBack)];
  const snareBottom: Measure = less(size.snareHeight, size.snareDepth);
  const floorTomAt: Place = [behind(size.floorTomSide), behind(size.floorTomBack)];
  const floorTomBottom: Measure = less(size.snareHeight, size.floorTomDepth);
  const tomBottom: Measure = less(size.tomHeight, size.tomDepth);
  const tomMiddle: Measure = plus(tomBottom, times(0.5, size.tomDepth));
  const bassAxis: Measure = times(times(0.5, drum.hoop.wide), bassDiameter);
  const drums: Pieces = {
    ...drumPieces("bassDrum", { diameter: bassDiameter, depth: bassDepth }, [0, bassAxis, 0], true, drum, DRUM),
    ...drumPieces(
      "snare",
      { diameter: snareDiameter, depth: size.snareDepth },
      [snareAt[0], snareBottom, snareAt[1]],
      false,
      drum,
      DRUM,
    ),
    ...drumPieces(
      "tomHigh",
      { diameter: tomDiameter, depth: size.tomDepth },
      [size.tomSide, tomBottom, size.tomFront],
      false,
      drum,
      DRUM,
    ),
    ...drumPieces(
      "tomFloor",
      { diameter: floorTomDiameter, depth: size.floorTomDepth },
      [floorTomAt[0], floorTomBottom, floorTomAt[1]],
      false,
      drum,
      DRUM,
    ),
  };
  for (const [index, turn] of headings.floorTom.entries()) {
    const reach: Measure = plus(times(legs.floorTom, floorTomDiameter), pole);
    const on = `tomFloorBearing${index}`;
    fixed[on] = { at: [floorTomAt[0], 0, floorTomAt[1]], ...turnedFrame("y", turn) };
    const top: Measure = plus(floorTomBottom, times(0.5, size.floorTomDepth));
    drums[`tomFloorLeg${index}`] = upright(pole, [0, reach], pole, top, { ...TUBES, on });
    drums[`tomFloorFoot${index}`] = ballPiece(pole, { matter: "rubber", at: [0, pole, reach], on });
  }
  // A spur leaves the bass drum's shell an eighth of a turn from its bottom.
  const shellRadius: Measure = times(0.5, bassDiameter);
  const root = ellipsePoint("bassSpur", shellRadius, shellRadius, 45);
  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    const z: Measure = times(spurs.along, bassDepth);
    const foot: IObjectPart.Point = [times(times(sign, spurs.out), bassDiameter), leg, z];
    drums[`spur${side}`] = rodBetween(leg, foot, [times(sign, root.x), less(bassAxis, root.y), z], TUBES);
    drums[`spurFoot${side}`] = ballPiece(leg, { matter: "rubber", at: foot });
  }

  /** A bow with its bell on the side of `up`, bored for its rod, from the face away from it. */
  const cymbalPieces = (
    name: string,
    diameter: Measure,
    [x, z]: Place,
    face: Measure,
    up: 1 | -1,
    on?: string,
  ): Pieces => {
    const turn = up === 1 ? OBJECT_TURNS.IDENTITY : OBJECT_TURNS.Y_TO_NEG_Y;
    const at = (height: Measure): IObjectPart.Point => [x, plus(face, times(times(up, height), diameter)), z];
    const [first, next, ...rest] = cymbal.bell.map((row) => ({
      y: times(row.up, diameter),
      radius: times(times(0.5, row.wide), diameter),
      bore,
    }));
    return {
      [name]: rodPiece(times(0.5, diameter), times(cymbal.bow, diameter), {
        ...BRONZE,
        bore,
        at: at(times(0.5, cymbal.bow)),
        turn,
        on,
      }),
      [`${name}Bell`]: turnedPiece([first!, next!, ...rest], { ...BRONZE, at: at(cymbal.bow), turn, on }),
    };
  };
  /** Height of a cymbal over the face away from its bell, of its diameter. */
  const crown: Measure = plus(cymbal.bow, cymbal.bell.at(-1)!.up);
  const nut = ([x, z]: Place, y: Measure, on?: string): IObjectPart.IPiece => {
    const height: Measure = times(stand.nut.height, standDiameter);
    return rodPiece(times(stand.nut.width, pole), height, {
      ...SOLID,
      bore: spike,
      at: [x, plus(y, times(0.5, height)), z],
      on,
    });
  };
  /** The middle of the bow between its bell and its edge, toward the drummer. */
  const struck = ([x, z]: Place, face: Measure, diameter: Measure, on: string): IObjectPart.ISite => ({
    at: [
      x,
      plus(face, times(cymbal.bow, diameter)),
      less(z, times(times(0.25, plus(1, cymbal.bell[0]!.wide)), diameter)),
    ],
    surface: {
      type: "rectangle",
      width: times(cymbal.struck, diameter),
      depth: times(cymbal.struck, diameter),
    },
    matter: "steel",
    on,
  });

  const hiHatAt: Place = [size.hiHatSide, behind(size.hiHatBack)];
  const lowerHat: Measure = less(hiHatHeight, gap);
  const cymbals: Pieces = {
    ...cymbalPieces("hiHat", hiHatDiameter, hiHatAt, hiHatHeight, 1, "hiHatRod"),
    ...cymbalPieces("hiHatLower", hiHatDiameter, hiHatAt, lowerHat, -1),
    hiHatNut: nut(hiHatAt, plus(hiHatHeight, times(crown, hiHatDiameter)), "hiHatRod"),
    ...standing(
      "hiHatStand",
      hiHatAt,
      plus(pedalHeight, times(stand.overPedal, pedalLength)),
      less(lowerHat, times(crown, hiHatDiameter)),
      standSpread,
      headings.hiHat,
      bore,
    ),
    hiHatRod: upright(
      spike,
      hiHatAt,
      plus(pedalHeight, times(times(0.5, pedal.thickness), pedalLength)),
      plus(hiHatHeight, times(stand.overHiHat, standDiameter)),
      { ...SOLID, on: "hiHatRod" },
    ),
  };
  const hung = [
    {
      name: "rideCymbal",
      tilt: "rideTilt",
      at: [behind(size.rideSide), size.rideFront] as Place,
      y: size.rideHeight,
    },
    {
      name: "crashCymbal",
      tilt: "crashTilt",
      at: [size.crashSide, size.crashFront] as Place,
      y: size.crashHeight,
    },
  ] as const;
  for (const { name, tilt, at, y } of hung) {
    const seated: Measure = less(y, felt);
    Object.assign(
      cymbals,
      cymbalPieces(name, cymbalDiameter, at, y, 1, tilt),
      standing(
        `${name}Stand`,
        at,
        times(feet.cymbal, standSpread),
        seated,
        standSpread,
        headings[name],
      ),
      {
        [`${name}Felt`]: upright(times(stand.feltWide, pole), at, seated, y, { matter: "fabric", bore }),
        [`${name}Spike`]: upright(spike, at, seated, plus(y, times(stand.overHung, standDiameter)), SOLID),
        // The cymbal tips in the room under its nut.
        [`${name}Nut`]: nut(at, plus(y, times(crown, cymbalDiameter), felt)),
      },
    );
  }

  // The beater's axle stands over the pedal's toe, a head's radius behind the skin, so that the
  // head touches it where the rod is upright.
  const share = (value: Measure): Measure => times(value, pedalLength);
  const ball: Measure = share(times(0.5, beater.head));
  const axle: IObjectPart.Point = [0, times(beater.axle, bassDiameter), times(-1, ball)];
  const rail: Measure = share(times(0.5, pedal.rail));
  const post: Measure = share(times(0.5, pedal.frame));
  /** A pedal and its floor frame, its hinge over a place of the floor. */
  const pedalPieces = (name: string, [x, z]: Place): Pieces => {
    const beam: Measure = share(plus(pedal.behind, pedal.toe));
    const railed = (sign: 1 | -1): IObjectPart.IPiece =>
      rodPiece(rail, beam, {
        ...SOLID,
        at: [plus(x, times(sign, post)), rail, plus(z, share(times(0.5, less(pedal.toe, pedal.behind))))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      });
    return {
      [`${name}Plate`]: boxPiece([share(pedal.plate), share(pedal.thickness), pedalLength], {
        matter: "aluminium",
        bevel: share(pedal.bevel),
        at: [x, pedalHeight, plus(z, share(0.5))],
        on: name,
      }),
      [`${name}Heel`]: boxPiece([share(plus(pedal.frame, pedal.rail)), pedalHeight, share(pedal.heel)], {
        matter: "aluminium",
        at: [x, times(0.5, pedalHeight), less(z, share(plus(pedal.behind, times(0.5, pedal.heel))))],
      }),
      [`${name}RailLeft`]: railed(1),
      [`${name}RailRight`]: railed(-1),
      [`${name}ToeBar`]: rodPiece(rail, times(2, post), {
        ...SOLID,
        at: [x, rail, plus(z, share(pedal.toe))],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    };
  };
  const kickAt: Place = [0, less(axle[2], share(pedal.toe))];
  const hiHatPedalAt: Place = [hiHatAt[0], less(hiHatAt[1], share(pedal.under))];
  const rod: Measure = times(beater.rod, bassDiameter);
  const pedals: Pieces = {
    ...pedalPieces("kickPedal", kickAt),
    ...pedalPieces("hiHatPedal", hiHatPedalAt),
    kickPostLeft: upright(rail, [post, axle[2]], rail, axle[1], SOLID),
    kickPostRight: upright(rail, [times(-1, post), axle[2]], rail, axle[1], SOLID),
    kickAxle: rodPiece(times(beater.bar, rail), times(2, post), {
      ...SOLID,
      at: axle,
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    }),
    beaterRod: upright(times(beater.wire, rail), [0, axle[2]], axle[1], plus(axle[1], rod), {
      ...SOLID,
      on: "kickBeater",
    }),
    beaterHead: ballPiece(ball, {
      matter: "fabric",
      at: [0, plus(axle[1], rod), axle[2]],
      on: "kickBeater",
    }),
  };

  const throneAt: Place = [0, behind(size.throneBack)];
  const seatBottom: Measure = less(throneHeight, times(seat.height, throneDiameter));
  const seated = (up: Measure, wide: Measure) => ({
    y: times(up, throneDiameter),
    radius: times(times(0.5, wide), throneDiameter),
  });
  const throne: Pieces = {
    throneSeat: turnedPiece(
      [
        seated(0, seat.edge),
        seated(seat.bevel, 1),
        seated(less(seat.height, seat.bevel), 1),
        seated(seat.height, seat.edge),
      ],
      { ...SEAT, at: [0, seatBottom, throneAt[1]] },
    ),
    ...standing(
      "throneStand",
      throneAt,
      times(feet.throne, throneDiameter),
      seatBottom,
      times(legs.throne, throneDiameter),
      headings.throne,
    ),
  };

  /** The hinge of a pedal at its heel, its toe side going down. */
  const pressed = ([x, z]: Place): IObjectPart.IMove => ({
    type: "hinge",
    range: [0, travel],
    at: [x, pedalHeight, z],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  const sole = ([x, z]: Place, on: string): IObjectPart.ISite => ({
    at: [x, plus(pedalHeight, share(times(0.5, pedal.thickness))), plus(z, share(0.5))],
    surface: { type: "rectangle", width: share(pedal.plate), depth: pedalLength },
    matter: "aluminium",
    on,
  });
  const head = (
    at: IObjectPart.Point,
    diameter: Measure,
    turn: IObjectPart.Turn = OBJECT_TURNS.IDENTITY,
  ): IObjectPart.ISite => ({
    at,
    turn,
    surface: { type: "round", radius: times(0.5, diameter) },
    matter: "plastic",
  });
  const swing: Measure = times(beater.gearing, travel);
  const kit = declareObjectPart({
    kg,
    fixed,
    pieces: dressPieces(
      {
        ...throne,
        ...drums,
        snareStand: upright(pole, snareAt, times(feet.snare, snareDiameter), snareBottom, TUBES),
        ...standLegs(fixed, "snareStand", {
          at: snareAt,
          joint: times(legs.snare, snareDiameter),
          reach: times(legs.snare, snareDiameter),
          radius: leg,
          headings: headings.snare,
          tube: TUBES,
        }),
        // An arm holds the high tom from a post on the bass drum's crown.
        tomHighStand: upright(
          pole,
          [0, size.tomFront],
          times(times(0.5, less(plus(drum.hoop.wide, 1), drum.shell)), bassDiameter),
          tomMiddle,
          TUBES,
        ),
        tomHighArm: rodPiece(leg, less(size.tomSide, times(times(0.5, less(1, drum.shell)), tomDiameter)), {
          ...TUBES,
          at: [
            times(0.5, less(size.tomSide, times(times(0.5, less(1, drum.shell)), tomDiameter))),
            tomMiddle,
            size.tomFront,
          ],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
        ...cymbals,
        ...pedals,
      },
      // A leg runs up from its foot here.
      [[/(Leg\d|^spur(Left|Right))$/, ROUND_DRESSES.legFromFoot], ...drumKitDress(params.build)],
    ),
    moves: {
      kickPedal: pressed(kickAt),
      // At rest the pedal's travel holds the beater back. The pieces are stated where it strikes.
      kickBeater: {
        type: "hinge",
        range: [0, swing],
        home: swing,
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        drive: "follower",
      },
      hiHatPedal: pressed(hiHatPedalAt),
      hiHatRod: {
        type: "slide",
        range: [0, gap],
        at: [hiHatAt[0], hiHatHeight, hiHatAt[1]],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        drive: "follower",
      },
      // Positive tips the edge toward the drummer down.
      ...Object.fromEntries(
        hung.map(({ tilt, at, y }): [string, IObjectPart.IMove] => [
          tilt,
          {
            type: "hinge",
            range: [times(-1, cymbal.tilt), cymbal.tilt],
            at: [at[0], y, at[1]],
            turn: OBJECT_TURNS.Y_TO_NEG_X,
          },
        ]),
      ),
    },
    rig: {
      couplings: [
        followingJoint("kickBeater", "kickPedal", beater.gearing),
        followingJoint("hiHatRod", "hiHatPedal", press),
      ],
      coordinates: hung.map(({ tilt }) => ({ coordinate: { of: tilt }, ...cymbal.felt })),
      loose: [{ type: "joints", id: "hungCymbals", joints: hung.map(({ tilt }) => tilt) }],
    },
    sites: {
      seat: {
        at: [0, throneHeight, throneAt[1]],
        surface: { type: "round", radius: times(0.5, throneDiameter) },
        matter: "leather",
      },
      bassDrum: head([0, bassAxis, 0], bassDiameter, OBJECT_TURNS.Y_TO_NEG_Z),
      snare: head([snareAt[0], size.snareHeight, snareAt[1]], snareDiameter),
      tomHigh: head([size.tomSide, size.tomHeight, size.tomFront], tomDiameter),
      tomFloor: head([floorTomAt[0], size.snareHeight, floorTomAt[1]], floorTomDiameter),
      hiHat: struck(hiHatAt, hiHatHeight, hiHatDiameter, "hiHatRod"),
      kickPlate: sole(kickAt, "kickPedal"),
      hiHatPlate: sole(hiHatPedalAt, "hiHatPedal"),
      beaterFace: {
        at: [0, plus(axle[1], rod), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "fabric",
        on: "kickBeater",
      },
      ...Object.fromEntries(
        hung.map(({ name, tilt, at, y }) => [name, struck(at, y, cymbalDiameter, tilt)]),
      ),
    },
  });
  return root.bind(kit);
}

/** A place on the floor. */
type Place = readonly [x: Measure, z: Measure];
