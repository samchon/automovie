import {
  AutoMovieArchetypeCanoe,
  AutoMovieArchetypeCanoePaddle,
  AutoMovieArchetypeDinghy,
  AutoMovieArchetypeKayak,
  AutoMovieArchetypeKayakPaddle,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAquaticCrew,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionProp,
  AutoMovieMotionVehicle,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../test/src/support/motions/captureRefusal";
import { motionHumanBody } from "../../../../test/src/support/human/motionHumanBody";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * Verify crew contacts and equipment on moving aquatic rigs.
 *
 * Scenarios:
 *
 * 1. Both scull stations and their oars read the same placed stroke on
 *    straight and turning parts of the course, and duplicate crew refuses.
 * 2. Canoe and kayak supports and paddle ends retain their distinct geometry.
 * 3. Crossing and reversing control tracks move the dinghy controls while
 *    the crew decks and sheet block stay fixed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify each hull and the contact, placement or control behavior it pins.
 * @evidence contracts/development/testing.md#behavioral-verification The cases prepare and read public hull and articulated-prop plans on their native and placed clocks.
 * @evidence contracts/development/testing.md#independent-expectations Authored geometry, constant-speed course equations, distinct site ids and symmetric control travel determine the expected outcomes.
 */
export function test_motions_sport_aquatic_crew_closeout(): void {
  scullStations();
  paddleEquipment();
  dinghyControls();
}

/**
 * Read both scull stations and every oar from one moving hull through a turn.
 *
 * Scenarios:
 *
 * 1. The shell leaves a straight and turns at 1 m/s. Stroke 1 is on the
 *    straight and stroke 4 is inside the turn. With film placement, both
 *    stations enter, extract and recover on the distance-driven clock.
 * 2. In drive and recovery, the crew frames match the independent entity
 *    site's frames. The blade tips cross the same waterline. Reverse queries
 *    preserve the seat, sole, grip and blade results.
 * 3. One performer cannot occupy both stations.
 */
function scullStations(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const { hull, crew } = scull(body);
  const read = AutoMovieEngineEntity.prepareReader(hull);
  const props: IAutoMovieMotionHumanAquaticCrew.IProps = {
    hull,
    crew,
    stroke: 1,
    waterline: 0,
    placement: { offset: 7, scale: 1.5 },
  };
  for (const stroke of [1, 4]) {
    const prepared: IAutoMovieMotionHumanAquaticCrew.IPrepared =
      AutoMovieMotionHumanAquaticCrew.prepareScull({ ...props, stroke });
    // Two metres at one metre per second. At 30 strokes/min the drive
    // lasts 49 percent of each cycle.
    const start: number = 2 + 2 * stroke;
    TestValidator.predicate(
      `stroke ${stroke} uses the placed distance clock`,
      nclose(prepared.catch, 7 + 1.5 * start, 1e-9) &&
        nclose(prepared.extraction, 7 + 1.5 * (start + 0.98), 1e-9) &&
        nclose(prepared.nextCatch, 7 + 1.5 * (start + 2), 1e-9),
    );
    for (const driving of [true, false, true]) {
      const local: number = start + (driving ? 0.49 : 1.49);
      const film: number = 7 + 1.5 * local;
      const frame = prepared.at(film);
      const root: IAutoMovieRigidTransform = read.root(local);
      const distance: number = local - 2;
      const turn: number = Math.max(0, distance - 6) / 4;
      TestValidator.predicate(
        "hull follows the straight or circular course at the same second",
        vclose(root.position, {
          x: 3 + 4 * (1 - Math.cos(turn)),
          y: 0,
          z: 10 + Math.min(distance, 6) + 4 * Math.sin(turn),
        }) &&
          vclose(
            AutoMovieEngineQuaternion.rotateVector(root.rotation, {
              x: 0,
              y: 0,
              z: 1,
            }),
            { x: Math.sin(turn), y: 0, z: Math.cos(turn) },
          ),
      );
      for (const [role, station] of [
        ["bow", 1],
        ["stroke", -1],
      ] as const) {
        const actual = frame[role];
        const ids = prepared.crew[role];
        for (const contact of [
          "seat",
          "leftFoot",
          "rightFoot",
          "leftGrip",
          "rightGrip",
          "leftBlade",
          "rightBlade",
        ] as const) {
          const expected: IAutoMovieRigidTransform = read.site(ids[contact])(
            local,
          );
          const target = actual[contact];
          const world: IAutoMovieRigidTransform =
            "frame" in target ? target.frame : target;
          TestValidator.predicate(
            `${role} ${contact} matches its site at film second ${film}`,
            vclose(world.position, expected.position) &&
              qclose(world.rotation, expected.rotation),
          );
        }
        TestValidator.predicate(
          `${role} keeps its seat centre and both blades follow immersion`,
          vclose(actual.seatPoint, {
            x: root.position.x + station * Math.sin(turn),
            y: 0.15,
            z: root.position.z + station * Math.cos(turn),
          }) &&
            actual.leftBlade.inWater === driving &&
            actual.rightBlade.inWater === driving,
        );
      }
    }
  }
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanAquaticCrew.prepareScull({
        ...props,
        crew: {
          ...crew,
          stroke: { ...crew.stroke, performer: crew.bow.performer },
        },
      }),
  );
  TestValidator.equals(
    "crew stations cannot share a performer",
    [refusal?.kind, refusal?.axis, refusal?.value],
    ["participant", "crew.stroke", "bowRower"],
  );
}

/**
 * Preserve the distinct canoe and kayak equipment frames as the hulls turn.
 *
 * Scenarios:
 *
 * 1. A canoe thwart and floor move together through a quarter turn. The
 *    floor sits below the thwart and the canoe paddle has one blade tip.
 * 2. The kayak's two symmetrical braces stay ahead of its seat on the same
 *    course, with two opposing working ends on its paddle.
 */
function paddleEquipment(): void {
  const canoe = AutoMovieArchetypeCanoe.create({ id: "canoe" }, 7);
  const kayak = AutoMovieArchetypeKayak.create({ id: "kayak" }, 7);
  const course = vehicleEntities.plan({
    start: { x: 2, z: 3, heading: 0 },
    legs: [{ kind: "turn", radius: 4, angle: 90 }],
    time: 9,
    cruise: 1,
    startSpeed: 1,
    endSpeed: 1,
  });
  const canoePlan = drive(AutoMovieEngineEntity.fromModel(canoe), course, {
    type: "hull",
    samples: WATERLINE,
  });
  const kayakPlan = drive(AutoMovieEngineEntity.fromModel(kayak), course, {
    type: "hull",
    samples: WATERLINE,
  });
  TestValidator.equals(
    "distinct moving hulls",
    [canoePlan.entity.id, kayakPlan.entity.id],
    ["canoe", "kayak"],
  );
  const c = AutoMovieEngineEntity.prepareReader(canoePlan);
  const k = AutoMovieEngineEntity.prepareReader(kayakPlan);
  const end: number = 9 + 2 * Math.PI;
  const floor = c.site("floor");
  const thwart = c.site("thwart0");
  const seat = k.site("seat");
  const left = k.site("leftFoot");
  const right = k.site("rightFoot");
  TestValidator.predicate(
    "the canoe support surfaces keep their heights and turn with the hull",
    floor(end).position.y < thwart(end).position.y &&
      nclose(floor(end).position.y, floor(9).position.y) &&
      nclose(thwart(end).position.y, thwart(9).position.y) &&
      vclose(c.root(end).position, { x: 6, y: 0, z: 7 }),
  );
  TestValidator.predicate(
    "the kayak's braces lead the seat along the new course heading",
    left(end).position.x > seat(end).position.x &&
      nclose(left(end).position.x, right(end).position.x) &&
      nclose(left(end).position.y, right(end).position.y) &&
      left(end).position.z < seat(end).position.z &&
      right(end).position.z > seat(end).position.z,
  );
  const single = AutoMovieArchetypeCanoePaddle.create({}, 7);
  const double = AutoMovieArchetypeKayakPaddle.create({}, 7);
  TestValidator.equals(
    "one blade and two distinct grips on the canoe paddle",
    single.affordances.map(({ id }) => id).sort((a, b) => a.localeCompare(b)),
    ["bladeTip", "shaftGrip", "topGrip"],
  );
  TestValidator.equals(
    "two blades and two distinct grips on the kayak paddle",
    double.affordances.map(({ id }) => id).sort((a, b) => a.localeCompare(b)),
    ["leftGrip", "leftTip", "rightGrip", "rightTip"],
  );
}

/**
 * Read the dinghy's controls against the same clock as its two crew decks.
 *
 * Scenarios:
 *
 * 1. An authored control track moves from port through centre to starboard.
 *    The clew, tiller and sheet move to opposite sides while both crew decks
 *    and the sheet block stay fixed to the hull.
 * 2. Reversing from centre instead restores the first control state on the
 *    same hull. Scrubbing across the branch point preserves its neutral pose.
 */
function dinghyControls(): void {
  const dinghy = AutoMovieArchetypeDinghy.create({ id: "dinghy" }, 7);
  const entity = AutoMovieEngineEntity.fromModel(dinghy);
  const placement: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.1, z: 4 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const controls = [
    ["boom", 30],
    ["rudder", 15],
    ["sheetSwing", 20],
  ] as const;
  function plan(abort: boolean): IAutoMovieMotionEntityReader {
    const result = AutoMovieMotionProp.articulate({
      entity,
      placement,
      tracks: controls.flatMap(([link, port]) => [
        {
          link,
          profile: {
            type: "minimum-jerk" as const,
            start: 10,
            end: 11,
            from: port,
            to: 0,
          },
        },
        {
          link,
          profile: {
            type: "minimum-jerk" as const,
            start: 11,
            end: 12,
            from: 0,
            to: abort ? port : -port,
          },
        },
      ]),
    });
    if (!result.success) throw new Error(result.reason);
    return AutoMovieEngineEntity.prepareReader(result.plan);
  }
  const crossed: IAutoMovieMotionEntityReader = plan(false);
  const returned: IAutoMovieMotionEntityReader = plan(true);
  TestValidator.equals(
    "both control outcomes use one dinghy",
    [crossed.entity, returned.entity],
    ["dinghy", "dinghy"],
  );
  for (const site of ["clew", "tiller", "mainSheet"] as const) {
    const read = crossed.site(site);
    const rewind = returned.site(site);
    const plus = read(10).position;
    const center = read(11).position;
    const minus = read(12).position;
    TestValidator.predicate(
      `${site} follows its own signed control travel`,
      Math.abs(plus.x - center.x) > 0.02 &&
        nclose(plus.x + minus.x, 2 * center.x) &&
        nclose(plus.y, minus.y) &&
        nclose(plus.z, minus.z) &&
        vclose(rewind(12).position, plus) &&
        vclose(rewind(11).position, center) &&
        vclose(read(11).position, center),
    );
  }
  for (const site of ["helmDeck", "crewDeck", "sheetBlock"] as const) {
    const read = crossed.site(site);
    const point = read(10).position;
    TestValidator.predicate(
      `${site} stays fixed through both control outcomes`,
      vclose(read(12).position, point) &&
        vclose(read(11).position, point) &&
        vclose(returned.site(site)(12).position, point),
    );
  }
  TestValidator.predicate(
    "the crew deck stays forward of the helm deck",
    crossed.site("crewDeck")(11).position.z >
      crossed.site("helmDeck")(11).position.z,
  );
}

const WATERLINE: IAutoMovieVector3[] = [
  { x: -0.1, y: 0, z: 0 },
  { x: 0.1, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Build a level shell with blades calibrated to tip through Y = 0. */
function scull(body: IAutoMovieMotionHumanBody): {
  hull: IAutoMovieMotionEntityPlan;
  crew: IAutoMovieMotionHumanAquaticCrew.IProps["crew"];
} {
  const bones: IAutoMovieArticulatedRig.IBone<string>[] = [
    { bone: "hull", parent: null, rest: at(0, 0, 0), joint: { type: "fixed" } },
  ];
  const sites: IAutoMovieSite[] = [];
  const slots: IAutoMovieEntity["slots"] = [];
  const sweep: string[] = [];
  const lift: string[] = [];
  const touch: number = 10;
  const angle: number = (touch * Math.PI) / 180;
  const depth: number = -(0.52 + Math.sin(angle)) / Math.cos(angle);

  function site(
    id: string,
    link: string,
    kind: IAutoMovieAffordance["kind"],
    frame: IAutoMovieTransform,
  ): string {
    sites.push({
      id,
      link,
      affordance: { id, kind, frame, extent: null, depth: 0.2 },
    });
    if (kind === "seat" || kind === "handle")
      slots.push({
        site: id,
        roles: [kind === "seat" ? "seat" : "grip"],
        capacity: 1,
        load: Infinity,
      });
    return id;
  }

  function station(
    role: string,
    z: number,
  ): IAutoMovieMotionHumanAquaticCrew.IStation {
    function gear(side: string, sign: number): readonly [string, string, string] {
      const name: string = role + side;
      const lock: string = name + "Lock";
      const dip: string = name + "Dip";
      sweep.push(lock);
      lift.push(dip);
      bones.push(
        {
          bone: lock,
          parent: "hull",
          rest: at(sign * 0.26, 0.52, z - 0.12),
          joint: {
            type: "revolute",
            axis: { x: 0, y: 1, z: 0 },
            limit: { type: "range", min: -30, max: 30 },
          },
        },
        {
          bone: dip,
          parent: lock,
          rest: at(0, 0, 0),
          joint: {
            type: "revolute",
            axis: { x: 0, y: 0, z: sign },
            limit: { type: "range", min: -5, max: 20 },
          },
        },
      );
      return [
        site(name + "Foot", "hull", "surface", at(sign * 0.1, -0.07, z - 0.52)),
        site(name + "Grip", dip, "handle", at(-sign * 0.1, 0, 0)),
        site(name + "Blade", dip, "surface", at(sign, depth, 0)),
      ];
    }
    const seat = at(0, 0.15, z - 0.1);
    seat.rotation = { x: 0, y: 1, z: 0, w: 0 };
    const [leftFoot, leftGrip, leftBlade] = gear("Left", -1);
    const [rightFoot, rightGrip, rightBlade] = gear("Right", 1);
    return {
      body,
      performer: role + "Rower",
      seat: site(role + "Seat", "hull", "seat", seat),
      leftFoot,
      rightFoot,
      leftGrip,
      rightGrip,
      leftBlade,
      rightBlade,
    };
  }

  const crew = { bow: station("bow", 1), stroke: station("stroke", -1) };
  const hull = drive(
    {
      id: "shell",
      profile: null,
      rig: { id: "shell", bones },
      bodies: [],
      sites,
      slots,
      effectors: [],
    },
    vehicleEntities.plan({
      start: { x: 3, z: 10, heading: 0 },
      legs: [
        { kind: "straight", length: 6 },
        { kind: "turn", radius: 4, angle: 90 },
      ],
      time: 2,
      cruise: 1,
      startSpeed: 1,
      endSpeed: 1,
    }),
    {
      type: "hull",
      samples: WATERLINE,
      oars: {
        sweep,
        lift,
        stroke: 2,
        catch: 20,
        finish: 20,
        touch,
        clear: 15,
        slip: { catch: 5, finish: 5 },
        rhythm: { slope: 0.008, intercept: 0.25, minimum: 26, maximum: 36 },
      },
    },
  );
  return { hull, crew };
}

/** Prepare a vehicle at its native film origin or report its admission error. */
function drive<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  vehicle: IAutoMovieVehicle<Link>,
): IAutoMovieMotionEntityPlan<Link> {
  const result: IAutoMovieMotionVehicleDrive.IResult<Link> =
    AutoMovieMotionVehicle.drive({ entity, trajectory, vehicle });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/** A level rigid frame before hull placement. */
function at(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
