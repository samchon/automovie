import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Observe contacts among three performers with exact film boundaries, using
 * a sphere on each pelvis as an independent clearance witness.
 *
 * Scenarios:
 * 1. A anchors B and C at successive sphere diameters, independent of order.
 * 2. The first touch ends when the second starts, including a reverse seek.
 * 3. Shared travel and independent paths keep each active pair's displayed
 *    contact through the handoff. The inactive member can leave or approach.
 * 4. A root yaw and an independent head joint retain displayed contact and
 *    material clearance. A head turn through a neighbour between keys refuses.
 * 5. A world root roll retains displayed contact and clearance. A larger
 *    roll sweeps through a neighbour between otherwise clear contact windows.
 * 6. Bounded world pitch turns the displayed root and surface normals in
 *    one or two cells. The second cell joins at the same angle and nonzero
 *    rate. A mixed-axis cell, singular pitch, and discontinuous joins refuse.
 * 7. A continuous two-cell pitch sweep penetrates a neighbour between clear
 *    keys while their contact is inactive.
 * 8. A world roll hands off to a world pitch at neutral with zero rate.
 *    A mismatched orientation, nonzero rate or second axis change refuses.
 * 9. A mixed-axis turn can collide within a cell with clear placed keys.
 * 10. Contact loss strictly between keys and penetration before a pair's
 *    opening are refused.
 * 11. Off-material sites, inconsistent cycles, uncovered windows
 *    and physical overrides refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios cover anchored and independent trajectories, exact contact handoffs, physical clearance and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Stage the authored paths through Performance and read its displayed poses and bilateral contact windows.
 * @evidence contracts/development/testing.md#independent-expectations Compare displayed axes and normals with analytic roll and pitch and the one-sided seam rates with the polynomial derivatives. Compare sphere gaps with centre distance minus both radii at clear keys, between keys and during contact.
 */
export async function test_motions_perform_group_contacts(): Promise<void> {
  const source = await humanFixtureBody("m-average");
  const origin = { x: 0, y: 0, z: 0 };
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const body: IAutoMovieMotionHumanBody = {
    ...source,
    colliders: {
      bones: ["hips"],
      segments: [
        {
          bone: "hips",
          offset: origin,
          rotation: identity,
          shapes: [
            {
              kind: "sphere",
              id: "pelvis",
              material: "skin",
              radius: 0.1,
              transform: { position: origin, rotation: identity },
            },
          ],
        },
      ],
    },
    surfaces: {
      ...source.surfaces,
      regions: {
        ...source.surfaces.regions,
        hipLeft: {
          bone: "hips",
          point: { x: 0.1, y: 0, z: 0 },
          normal: { x: 1, y: 0, z: 0 },
        },
        hipRight: {
          bone: "hips",
          point: { x: -0.1, y: 0, z: 0 },
          normal: { x: -1, y: 0, z: 0 },
        },
      },
    },
  };
  const members = ["a", "b", "c"];
  const group: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    members,
    anchor: "a",
    contacts: [
      {
        a: { subject: "a", part: "seat", region: "hipLeft" },
        b: { subject: "b", part: "seat", region: "hipRight" },
        start: 0.125,
        end: 0.625,
      },
      {
        a: { subject: "b", part: "seat", region: "hipLeft" },
        b: { subject: "c", part: "seat", region: "hipRight" },
        start: 0.625,
        end: 1.125,
      },
    ],
  };
  const make = (
    order: readonly string[],
    positions: readonly number[] = [0, 3, 6],
    input: IAutoMovieMotionHumanPerformance.IGroupContacts = group,
    lastEnd: number = 2,
    stagedBody: IAutoMovieMotionHumanBody | ((subject: string) => IAutoMovieMotionHumanBody) = body,
    travel?: readonly Travel[],
    certified: boolean = true,
  ): AutoMovieMotionHumanPerformance => {
    const performers: IAutoMovieMotionHumanPerformer[] = order.map(
      (subject, index) => ({
        subject,
        body: typeof stagedBody === "function"
          ? stagedBody(subject)
          : stagedBody,
        at: { x: positions[index]!, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }),
    );
    return new AutoMovieMotionHumanPerformance({
      seed: "group-contacts",
      performers,
      composition: AutoMovieEngineComposition.parallel(...order.map((subject, index) =>
        AutoMovieMotionHumanChain.subject(subject).play({
          name: "groupHeldPose",
          template: hold,
          params: {
            end: subject === "c" ? lastEnd : 2,
            travel: travel?.[index],
          },
        }).node,
      )),
      groupContacts: certified ? [input] : [],
    });
  };

  const film = make(members);
  const reversed = make([...members].reverse(), [6, 3, 0], {
    ...group,
    members: [...members].reverse(),
  });
  const centres = members.map(
    (subject) => film.pose(subject)(0.5).root!.translation.x,
  );
  assert.ok(nclose(centres[1]! - centres[0]!, 0.2, 1e-9));
  assert.ok(nclose(centres[2]! - centres[0]!, 0.4, 1e-9));
  for (const [index, subject] of members.entries())
    assert.ok(nclose(reversed.pose(subject)(0.5).root!.translation.x, centres[index]!, 1e-9));

  const reader = film.frame({
    people: members.map((subject) => ({ subject, contacts: true })),
  });
  assert.ok(reader.success);
  const show = (time: number) => reader.value(time).people.map(({ contacts }) =>
    contacts!.active.filter(
      ({ window }) => window.contact.support.kind === "person",
    ),
  );
  const handoff = reader.value(0.625).people[1]!.contacts!;
  assert.deepEqual(
    handoff.events.filter(({ event }) => event.contact.window.contact.support.kind === "person")
      .map(({ event }) => event.type),
    ["end", "start"],
  );
  assert.deepEqual(
    show(0.625).map((items) => items.length),
    [0, 1, 1],
  );
  assert.deepEqual(
    show(1.125).map((items) => items.length),
    [0, 0, 0],
  );
  const before = show(0.125);
  assert.deepEqual(
    before.map((items) => items.length),
    [1, 1, 0],
  );
  for (const pair of before.flat()) {
    assert.equal(pair.effector.geometry.type, "normal");
    assert.equal(pair.support.geometry.type, "normal");
    assert.ok(
      nclose(
        pair.effector.geometry.point.x,
        pair.support.geometry.point.x,
        1e-9,
      ),
    );
  }

  const moving = make(members, undefined, group, undefined, body, [1, 1, 1]);
  const movingReader = moving.frame({
    people: members.map((subject) => ({ subject, contacts: true })),
  });
  assert.ok(movingReader.success);
  const readMoving: IAutoMovieMotionHumanPerformance.IDisplayReader =
    movingReader.value;
  const startZ = moving.pose("a")(0).root!.translation.z;
  for (const time of [1, 0.25, 0.625]) {
    const progress = time / 2;
    const translated = progress ** 3 * (10 - 15 * progress + 6 * progress ** 2);
    for (const [index, subject] of members.entries()) {
      const root = moving.pose(subject)(time).root!.translation;
      assert.ok(nclose(root.x, centres[0]! + 0.2 * index, 1e-9));
      assert.ok(nclose(root.z, startZ + translated, 1e-9));
    }
    const active: IAutoMovieMotionHumanPerformance.IDisplayedContact[][] =
      readMoving(time).people.map(({ contacts }) =>
        contacts!.active.filter(
          ({ window }) => window.contact.support.kind === "person",
        ),
      );
    assert.deepEqual(
      active.map((items) => items.length),
      time < 0.625 ? [1, 1, 0] : [0, 1, 1],
    );
    for (const pair of active.flat()) {
      const { effector, support } = pair;
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(effector.geometry.point[axis], support.geometry.point[axis], 1e-9));
    }
  }

  const vector = (z: number, x: number = 0): IAutoMovieVector3 => ({
    x,
    y: 0,
    z,
  });
  const own: ITravel = {
    positions: [origin, vector(0.1), vector(0.3), vector(0.85)],
  };
  const relay: ITravel = {
    positions: [origin, vector(0.1), vector(0.3), vector(0.6)],
  };
  const incoming: ITravel = {
    positions: [origin, vector(-0.2), vector(0.3), vector(0.6)],
  };
  const independent = make(members, undefined, group, undefined, body, [
    own,
    relay,
    incoming,
  ]);
  const independentReader = independent.frame({
    people: members.map((subject) => ({ subject, contacts: true })),
  });
  assert.ok(independentReader.success);
  for (const time of [0.75, 0.25, 0.625, 0.5, 1, 0.125, 1.125]) {
    const roots = members.map(
      (subject) => independent.pose(subject)(time).root!.translation,
    );
    for (const [i, left] of roots.entries())
      for (const right of roots.slice(i + 1))
        assert.ok(Math.hypot(right.x - left.x, right.y - left.y, right.z - left.z) >= 0.2 - 1e-9);
    const frame = independentReader.value(time);
    const active = frame.people.map(({ contacts }) =>
      contacts!.active.filter(
        ({ window }) => window.contact.support.kind === "person",
      ),
    );
    assert.deepEqual(
      active.map((items) => items.length),
      time < 0.625 ? [1, 1, 0] : time < 1.125 ? [0, 1, 1] : [0, 0, 0],
    );
    for (const { effector, support } of active.flat()) {
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(effector.geometry.point[axis], support.geometry.point[axis], 1e-9));
    }
  }
  assert.ok(independent.pose("b")(0.25).root!.translation.z -
    independent.pose("c")(0.25).root!.translation.z > 0.29);
  assert.ok(independent.pose("a")(1).root!.translation.z -
    independent.pose("b")(1).root!.translation.z > 0.04);

  const headOffset = { x: 0, y: 0, z: 0.12 };
  const articulatedBody: IAutoMovieMotionHumanBody = {
    ...body,
    colliders: {
      bones: ["hips", "head"],
      segments: [
        ...body.colliders.segments,
        {
          bone: "head",
          offset: headOffset,
          rotation: identity,
          shapes: [
            {
              kind: "sphere",
              id: "head",
              material: "skin",
              radius: 0.095,
              transform: { position: origin, rotation: identity },
            },
          ],
        },
      ],
    },
  };
  const still: ITravel = { positions: [origin, origin, origin, origin] };
  // The clinical twist in this polynomial is zero at both ends and reaches
  // `degrees` in the middle. The endpoints are also contact-phase boundaries.
  const nod = (degrees: number): IAutoMovieMotionHumanPreparedCurve => {
    const width: number = 0.625 - 0.25;
    return {
      times: [0.25, 0.625],
      width: 3,
      degree: 3,
      coefficients: [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        4 * degrees / width,
        -4 * degrees / (width * width),
        0,
      ],
    };
  };
  const articulated = make(
    members,
    undefined,
    group,
    undefined,
    articulatedBody,
    [{ ...still, yaw: [0, 0.5, 0.75, 1] }, { ...still, head: nod(0.8) }, still],
  );
  const headCentre = (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const head = bones[AutoMovieEngineBoneIndex.head]!;
    return AutoMovieEngineVector3.add(
      head.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(head.worldRotation, headOffset),
    );
  };
  const readArticulatedHead = articulated.bones("b");
  assert.ok(
    AutoMovieEngineQuaternion.rotateVector(articulated.pose("a")(0.5).root!.rotation, vector(1)).x > 0.005,
  );
  assert.ok(
    AutoMovieEngineVector3.distance(headCentre(readArticulatedHead(0.25)), headCentre(readArticulatedHead(0.4375))) > 0.001,
  );
  const showArticulated = articulated.frame({
    people: members.map((subject) => ({ subject, contacts: true })),
  });
  assert.ok(showArticulated.success);
  for (const time of [0.5, 0.125, 0.625, 0.875]) {
    const active: IAutoMovieMotionHumanPerformance.IDisplayedContact[] =
      showArticulated.value(time).people.flatMap(({ contacts }) =>
        contacts!.active.filter(
          ({ window }) => window.contact.support.kind === "person",
        ),
      );
    assert.equal(active.length, 2);
    for (const { effector, support } of active) {
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      assert.ok(
        AutoMovieEngineVector3.distance(effector.geometry.point, support.geometry.point) <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
  }

  const collision: readonly Travel[] = [
    still,
    { ...still, head: nod(20) },
    still,
  ];
  const unbound = make(
    members,
    [0, 0.2, 0.4],
    group,
    undefined,
    articulatedBody,
    collision,
    false,
  );
  const gap = (movie: AutoMovieMotionHumanPerformance, time: number): number => {
    const center = headCentre(movie.bones("b")(time));
    return Math.min(...["a", "c"].map((subject): number =>
      AutoMovieEngineVector3.distance(center, headCentre(movie.bones(subject)(time))) - 0.19,
    ));
  };
  assert.ok(
    gap(unbound, 0.25) > 0 && gap(unbound, 0.625) > 0 && gap(unbound, 0.4375) < -AutoMovieEngineFilmTolerance.SELF,
  );
  assert.throws(
    () => make(members, undefined, group, undefined, articulatedBody, collision),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" &&
      error.reason.includes("interpenetrate"),
  );

  const turnStart = 0.25;
  const turnEnd = 0.625;
  const turnSpan = turnEnd - turnStart;
  const turnMiddle = turnStart + turnSpan / 2;
  const turnCurve = (
    axis: 0 | 2,
    radians: number,
    base: IAutoMovieQuaternion = identity,
    start: number = turnStart,
    end: number = turnEnd,
  ): IAutoMovieMotionHumanPreparedCurve => {
    // The scale 16u²(1−u)² makes the curve return with zero endpoint rates.
    const scale: number = 16 * radians;
    const span: number = end - start;
    const fixed: readonly number[] = [0, 0, 0, 0, 0, 0];
    const turn: readonly number[] = [
      0,
      0,
      scale / span ** 2,
      -2 * scale / span ** 3,
      scale / span ** 4,
      0,
    ];
    return {
      times: [start, end],
      width: 4,
      degree: 5,
      origins: [base.x, base.y, base.z, base.w],
      coefficients: [
        ...(axis === 0 ? turn : fixed),
        ...fixed,
        ...(axis === 2 ? turn : fixed),
      ],
    };
  };
  const turnAngle = (peak: number, time: number, start = turnStart, end = turnEnd): number => {
    const progress: number = Math.min(
      1,
      Math.max(0, (time - start) / (end - start)),
    );
    return 16 * peak * (progress * (1 - progress)) ** 2;
  };
  const assertClearance = (resolved: readonly IAutoMovieResolvedBones[]): void => {
    const spheres = resolved.map((bones) => [
      {
        centre: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        radius: 0.1,
      },
      { centre: headCentre(bones), radius: 0.095 },
    ]);
    for (const [i, left] of spheres.entries())
      for (const right of spheres.slice(i + 1))
        for (const a of left)
          for (const b of right)
            assert.ok(AutoMovieEngineVector3.distance(a.centre, b.centre) - a.radius - b.radius >= -AutoMovieEngineFilmTolerance.SELF);
  };
  const rolling = (radians: number): readonly Travel[] => {
    return [still, { ...still, rotation: turnCurve(2, radians) }, still];
  };
  // The floor-level root gives the pelvis a lever of about 0.92 metres.
  // A 0.2 degree roll moves the site about 3.2 mm at its peak.
  const rollAngle = Math.PI / 900;
  const tilted = make(
    members,
    undefined,
    group,
    undefined,
    articulatedBody,
    rolling(rollAngle),
  );
  const showTilted = tilted.frame({
    people: members.map((subject) => ({ subject, contacts: true })),
  });
  assert.ok(showTilted.success);
  const tiltedBones = members.map((subject) => tilted.bones(subject));
  const tiltedRoot = tilted.pose("b");
  const turnSamples = Array.from(
    { length: 31 },
    (_, index) => turnStart + (index + 1) * turnSpan / 32,
  );
  for (const time of [
    1.125,
    turnMiddle,
    0.125,
    turnEnd,
    turnStart,
    ...turnSamples,
  ]) {
    const angle: number = turnAngle(rollAngle, time);
    const axis = AutoMovieEngineQuaternion.rotateVector(
      tiltedRoot(time).root!.rotation,
      vector(0, 1),
    );
    assert.ok(nclose(axis.x, Math.cos(angle), 1e-9));
    assert.ok(nclose(axis.y, Math.sin(angle), 1e-9));
    assert.ok(nclose(axis.z, 0, 1e-9));
    const active: IAutoMovieMotionHumanPerformance.IDisplayedContact[] =
      showTilted.value(time).people.flatMap(({ contacts }) =>
        contacts!.active.filter(
          ({ window }) => window.contact.support.kind === "person",
        ),
      );
    assert.equal(active.length, time < 1.125 ? 2 : 0);
    for (const { effector, support } of active) {
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      assert.ok(
        AutoMovieEngineVector3.distance(effector.geometry.point, support.geometry.point) <= AutoMovieEngineFilmTolerance.SITE,
      );
      assert.ok(
        nclose(
          AutoMovieEngineVector3.dot(
            effector.geometry.normal,
            support.geometry.normal,
          ),
          -Math.cos(angle),
          1e-9,
        ),
      );
    }
    assertClearance(tiltedBones.map((read) => read(time)));
  }

  const interrupted: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    ...group,
    contacts: [{ ...group.contacts[0]!, end: turnStart }, group.contacts[1]!],
  };
  const sweep = rolling(Math.PI / 30);
  const freeRoll = make(
    members,
    [0, 0.2, 0.4],
    interrupted,
    undefined,
    articulatedBody,
    sweep,
    false,
  );
  assert.ok(gap(freeRoll, turnStart) > 0 && gap(freeRoll, turnEnd) > 0);
  assert.ok(gap(freeRoll, turnMiddle) < -AutoMovieEngineFilmTolerance.SELF);
  assert.throws(
    () => make(members, undefined, interrupted, undefined, articulatedBody, sweep),
    (error) =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "groupContacts[0]" &&
      error.reason.includes("interpenetrate") &&
      typeof error.value === "object" && error.value !== null &&
      "time" in error.value && typeof error.value.time === "number" &&
      turnStart < error.value.time && error.value.time < turnEnd,
  );

  // Keep the spherical sites close to the X axis and give their outward normals
  // a transverse component so they visibly turn at the 0.1 degree pitch peak.
  const outward: IAutoMovieVector3 = {
    x: Math.sqrt(1 - 0.01 ** 2),
    y: 0,
    z: 0.01,
  };
  const opposite: IAutoMovieVector3 = AutoMovieEngineVector3.scale(outward, -1);
  const pitchedBody: IAutoMovieMotionHumanBody = {
    ...articulatedBody,
    surfaces: {
      ...articulatedBody.surfaces,
      regions: {
        ...articulatedBody.surfaces.regions,
        hipLeft: {
          bone: "hips",
          point: AutoMovieEngineVector3.scale(outward, 0.1),
          normal: outward,
        },
        hipRight: {
          bone: "hips",
          point: AutoMovieEngineVector3.scale(opposite, 0.1),
          normal: opposite,
        },
      },
    },
  };
  const stations: readonly number[] = [0, 0.2, 0.4];
  const pitchGroup: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    members,
    contacts: group.contacts,
  };
  const initialPitch: number = -2;
  const pitchBase: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    initialPitch,
  );
  const pitchPeak: number = Math.PI / 1800;
  const pitchedStill: ITravel = {
    ...still,
    rotation: turnCurve(0, 0, pitchBase),
  };
  const localSeam: number = 0.25;
  const seam: number = turnStart + localSeam * turnSpan;
  const splitTurn = (peak: number): IAutoMovieMotionHumanPreparedCurve => {
    const initial = turnCurve(0, peak, pitchBase);
    const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      initialPitch + turnAngle(peak, seam) * 180 / Math.PI,
    );
    // Expand the same quartic at u = 1/4 and start from its seam orientation.
    // Store the opposite quaternion sign in the later cell.
    return {
      ...initial,
      times: [turnStart, seam, turnEnd],
      origins: [...initial.origins!, -q.x, 0, 0, -q.w],
      coefficients: [
        ...initial.coefficients,
        0,
        3 * peak / turnSpan,
        -2 * peak / turnSpan ** 2,
        -16 * peak / turnSpan ** 3,
        16 * peak / turnSpan ** 4,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
      ],
    };
  };
  const travelPitch = (rotation: IAutoMovieMotionHumanPreparedCurve): readonly Travel[] =>
    [pitchedStill, { ...still, rotation }, pitchedStill];
  const neutralHips: IAutoMovieQuaternion = film.bones("a")(
    0.125,
  )[AutoMovieEngineBoneIndex.hips]!.worldRotation;
  const neutralNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    neutralHips,
    outward,
  );
  const forward: IAutoMovieVector3 = vector(1);
  const pitchVector = ({ x, y, z }: IAutoMovieVector3, angle: number): IAutoMovieVector3 => ({
    x,
    y: y * Math.cos(angle) - z * Math.sin(angle),
    z: y * Math.sin(angle) + z * Math.cos(angle),
  });
  const split: IAutoMovieMotionHumanPreparedCurve = splitTurn(pitchPeak);
  const twoCells = make(
    members,
    stations,
    pitchGroup,
    undefined,
    pitchedBody,
    travelPitch(split),
  );
  const delta: number = 1e-6;
  for (const movie of [
    make(
      members,
      stations,
      pitchGroup,
      undefined,
      pitchedBody,
      travelPitch(turnCurve(0, pitchPeak, pitchBase)),
    ),
    twoCells,
  ]) {
    const readPitch = movie.frame({
      people: members.map((subject) => ({
        subject,
        pose: true,
        bones: ["hips", "head"],
        contacts: true,
      })),
    });
    assert.ok(readPitch.success);
    for (const time of [
      1.125,
      turnMiddle,
      0.125,
      seam + delta,
      seam,
      seam - delta,
      turnEnd,
      turnStart,
      ...turnSamples,
    ]) {
      const { people } = readPitch.value(time);
      let activeCount: number = 0;
      for (const person of people) {
        const angle: number = initialPitch * (Math.PI / 180) + (person.subject === "b" ? turnAngle(pitchPeak, time) : 0);
        assert.ok(
          vclose(
            AutoMovieEngineQuaternion.rotateVector(
              person.pose!.root!.rotation,
              forward,
            ),
            pitchVector(forward, angle),
            1e-9,
          ),
        );
        const pelvis: IAutoMovieVector3 = person.bones![AutoMovieEngineBoneIndex.hips]!.worldPosition;
        for (const { window, effector, support } of person.contacts!.active) {
          if (window.contact.support.kind !== "person") continue;
          ++activeCount;
          assert.equal(effector.geometry.type, "normal");
          assert.equal(support.geometry.type, "normal");
          const side: number = window.contact.region === "hipLeft" ? 1 : -1;
          const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            pitchVector(neutralNormal, angle),
            side,
          );
          assert.ok(vclose(effector.geometry.normal, normal, 1e-9));
          assert.ok(
            vclose(
              effector.geometry.point,
              AutoMovieEngineVector3.add(
                pelvis,
                AutoMovieEngineVector3.scale(normal, 0.1),
              ),
              1e-9,
            ),
          );
          assert.ok(
            AutoMovieEngineVector3.distance(effector.geometry.point, support.geometry.point) <= AutoMovieEngineFilmTolerance.SITE,
          );
          assert.ok(
            AutoMovieEngineVector3.dot(effector.geometry.normal, support.geometry.normal) < 0,
          );
          const partner: string = window.contact.support.subject;
          const otherPelvis: IAutoMovieVector3 = people.find(
            ({ subject }) => subject === partner,
          )!.bones![AutoMovieEngineBoneIndex.hips]!.worldPosition;
          assert.ok(
            AutoMovieEngineVector3.distance(pelvis, otherPelvis) - 0.2 <= AutoMovieEngineFilmTolerance.SITE,
          );
        }
      }
      assert.equal(activeCount, time < 1.125 ? 2 : 0);
      assertClearance(people.map(({ bones }) => bones!));
    }
  }
  const readTwoCellPitch = twoCells.pose("b");
  const shownAngle = (time: number): number => {
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      readTwoCellPitch(time).root!.rotation,
      forward,
    );
    return Math.atan2(-direction.y, direction.z);
  };
  const rate: number = 32 * pitchPeak * localSeam * (1 - localSeam) * (1 - 2 * localSeam) / turnSpan;
  assert.ok(
    nclose((shownAngle(seam) - shownAngle(seam - delta)) / delta, rate, 1e-7),
  );
  assert.ok(
    nclose((shownAngle(seam + delta) - shownAngle(seam)) / delta, rate, 1e-7),
  );

  const stride: number = split.degree + 1;
  const alter = (index: number, value: number): IAutoMovieMotionHumanPreparedCurve => ({
    ...split,
    coefficients: split.coefficients.map((coefficient, i) =>
      i === index ? value : coefficient,
    ),
  });
  const refused: readonly (readonly [IAutoMovieMotionHumanPreparedCurve, string])[] = [
    [alter(4 * stride + 2, 0.01), "single world axis"],
    [alter(3 * stride, 0.01), "orientation is discontinuous"],
    [alter(3 * stride + 1, 0), "angular rate is discontinuous"],
    [splitTurn(Math.PI / 2), "pitch interval bounded within 45 degrees"],
  ];
  for (const [rotation, reason] of refused)
    assert.throws(
      () => make(members, stations, pitchGroup, undefined, pitchedBody, travelPitch(rotation)),
      (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" && error.reason.includes(reason),
    );

  // Move B's actual head sphere beside A's, clear by 8 mm at the held pitch.
  // A small forward pitch closes that gap through B's head-to-root lever.
  const headIndex: number = AutoMovieEngineBoneIndex.head;
  const head = twoCells.bones("b")(turnStart)[headIndex]!;
  const shift: IAutoMovieVector3 = {
    x: 0.04 - 0.2,
    y: 0,
    z: -Math.sqrt(0.198 ** 2 - 0.04 ** 2),
  };
  const shiftedHead: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    headOffset,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(head.worldRotation),
      shift,
    ),
  );
  const alteredBody: IAutoMovieMotionHumanBody = {
    ...pitchedBody,
    colliders: {
      ...pitchedBody.colliders,
      segments: pitchedBody.colliders.segments.map((segment) =>
        segment.bone === "head" ? { ...segment, offset: shiftedHead } : segment,
      ),
    },
  };
  const betweenContacts: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    ...pitchGroup,
    contacts: interrupted.contacts,
  };
  const collisionBody = (subject: string): IAutoMovieMotionHumanBody => subject === "b"
    ? alteredBody
    : pitchedBody;
  const collisionSweep: readonly Travel[] = travelPitch(splitTurn(0.015));
  const loosePitch = make(
    members,
    stations,
    betweenContacts,
    undefined,
    collisionBody,
    collisionSweep,
    false,
  );
  const readLeft = loosePitch.bones("a");
  const readMiddle = loosePitch.bones("b");
  const pitchGap = (time: number): number => {
    const bone = readMiddle(time)[headIndex]!;
    const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, shiftedHead),
    );
    return AutoMovieEngineVector3.distance(headCentre(readLeft(time)), shifted) - 0.19;
  };
  assert.ok(pitchGap(turnStart) > 0 && pitchGap(turnEnd) > 0);
  assert.ok(pitchGap(seam) > -AutoMovieEngineFilmTolerance.SELF);
  assert.ok(pitchGap(turnMiddle) < -AutoMovieEngineFilmTolerance.SELF);
  assert.throws(
    () => make(members, stations, betweenContacts, undefined, collisionBody, collisionSweep),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" &&
      error.reason.includes("interpenetrate") && typeof error.value === "object" && error.value !== null &&
      "time" in error.value && typeof error.value.time === "number" && seam < error.value.time && error.value.time < turnEnd,
  );

  // Dyadic durations and peaks make each polynomial neutral and at rest at its ends exactly.
  const axisChange: number = 0.5;
  const mixedEnd: number = 0.75;
  const mixedPeak: number = 1 / 1024;
  const mixedPitch: IAutoMovieMotionHumanPreparedCurve = turnCurve(
    0,
    mixedPeak,
    { ...identity, w: -1 },
    axisChange,
    mixedEnd,
  );
  const mixedTurn = (peak: number): IAutoMovieMotionHumanPreparedCurve => {
    const initial: IAutoMovieMotionHumanPreparedCurve = turnCurve(
      2,
      peak,
      identity,
      turnStart,
      axisChange,
    );
    return {
      ...initial,
      times: [turnStart, axisChange, mixedEnd],
      coefficients: [...initial.coefficients, ...mixedPitch.coefficients],
      origins: [...initial.origins!, ...mixedPitch.origins!],
    };
  };
  const travelMixed = (rotation: IAutoMovieMotionHumanPreparedCurve): readonly Travel[] =>
    [still, { ...still, rotation }, still];
  const mixed: IAutoMovieMotionHumanPreparedCurve = mixedTurn(mixedPeak);
  const mixedFilm = make(
    members,
    stations,
    pitchGroup,
    undefined,
    pitchedBody,
    travelMixed(mixed),
  );
  const showMixed = mixedFilm.frame({
    people: members.map((subject) => ({
      subject,
      pose: true,
      bones: ["hips", "head"],
      contacts: true,
    })),
  });
  assert.ok(showMixed.success);
  const sideAxis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const rollVector = ({ x, y, z }: IAutoMovieVector3, angle: number): IAutoMovieVector3 => ({
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
    z,
  });
  const rollMiddle: number = (turnStart + axisChange) / 2;
  const pitchMiddle: number = (axisChange + mixedEnd) / 2;
  for (const time of [
    1.125,
    rollMiddle,
    pitchMiddle,
    axisChange + delta,
    axisChange,
    axisChange - delta,
    0.125,
    turnStart,
    mixedEnd,
  ]) {
    const { people } = showMixed.value(time);
    const middle = people.find(({ subject }) => subject === "b")!;
    const roll: number = turnAngle(mixedPeak, time, turnStart, axisChange);
    const pitch: number = turnAngle(mixedPeak, time, axisChange, mixedEnd);
    const shown: IAutoMovieQuaternion = middle.pose!.root!.rotation;
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(shown, sideAxis),
        rollVector(sideAxis, roll),
        1e-9,
      ),
    );
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(shown, forward),
        pitchVector(forward, pitch),
        1e-9,
      ),
    );
    const active = people.flatMap((person) => person.contacts!.active.filter(
      ({ window }) => window.contact.support.kind === "person",
    ).map((contact) => ({ subject: person.subject, ...contact })));
    assert.equal(active.length, time < 1.125 ? 2 : 0);
    for (const { subject, effector, support, window } of active) {
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      const normal: IAutoMovieVector3 = subject === "b"
        ? pitchVector(rollVector(neutralNormal, roll), pitch)
        : neutralNormal;
      const side: number = window.contact.region === "hipLeft" ? 1 : -1;
      assert.ok(
        vclose(
          effector.geometry.normal,
          AutoMovieEngineVector3.scale(normal, side),
          1e-9,
        ),
      );
      assert.ok(
        AutoMovieEngineVector3.dot(effector.geometry.normal, support.geometry.normal) < 0,
      );
      assert.ok(
        AutoMovieEngineVector3.distance(effector.geometry.point, support.geometry.point) <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
    assertClearance(people.map(({ bones }) => bones!));
  }
  const readMixed = mixedFilm.pose("b");
  const basisY = (axis: IAutoMovieVector3, time: number): number =>
    AutoMovieEngineQuaternion.rotateVector(
      readMixed(time).root!.rotation,
      axis,
    ).y;
  assert.ok(
    nclose(
      (basisY(sideAxis, axisChange) - basisY(sideAxis, axisChange - delta)) / delta,
      0,
      1e-6,
    ),
  );
  assert.ok(
    nclose(
      (basisY(forward, axisChange + delta) - basisY(forward, axisChange)) / delta,
      0,
      1e-6,
    ),
  );

  const changeMixed = (index: number, value: number): IAutoMovieMotionHumanPreparedCurve => ({
    ...mixed,
    coefficients: mixed.coefficients.map((coefficient, i) =>
      i === index ? value : coefficient,
    ),
  });
  const thirdTurn: IAutoMovieMotionHumanPreparedCurve = turnCurve(
    2,
    mixedPeak,
    identity,
    mixedEnd,
    1,
  );
  const secondChange: IAutoMovieMotionHumanPreparedCurve = {
    ...mixed,
    times: [...mixed.times, 1],
    coefficients: [...mixed.coefficients, ...thirdTurn.coefficients],
    origins: [...mixed.origins!, ...thirdTurn.origins!],
  };
  const mixedRefusals: readonly (readonly [IAutoMovieMotionHumanPreparedCurve, string])[] = [
    [changeMixed(2 * stride, 0.001), "shared neutral orientation"],
    [changeMixed(3 * stride, 0.001), "shared neutral orientation"],
    [changeMixed(3 * stride + 1, 0.001), "zero angular rate"],
    [secondChange, "change world axis only once"],
  ];
  for (const [rotation, reason] of mixedRefusals)
    assert.throws(
      () => make(members, stations, pitchGroup, undefined, pitchedBody, travelMixed(rotation)),
      (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" && error.reason.includes(reason),
    );

  const mixedSweep: readonly Travel[] = travelMixed(mixedTurn(1 / 16));
  const freeMixed = make(
    members,
    stations,
    betweenContacts,
    undefined,
    pitchedBody,
    mixedSweep,
    false,
  );
  for (const time of [0.125, turnStart, axisChange, turnEnd, mixedEnd, 1.125])
    assert.ok(gap(freeMixed, time) > 0);
  assert.ok(gap(freeMixed, rollMiddle) < -AutoMovieEngineFilmTolerance.SELF);
  assert.throws(
    () => make(members, stations, betweenContacts, undefined, pitchedBody, mixedSweep),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" &&
      error.reason.includes("interpenetrate") && typeof error.value === "object" && error.value !== null &&
      "time" in error.value && typeof error.value.time === "number" && turnStart < error.value.time && error.value.time < axisChange &&
      gap(freeMixed, error.value.time) < -AutoMovieEngineFilmTolerance.SELF,
  );

  const quarter: ITravel = { ...still, rotation: turnCurve(0, Math.PI / 2) };
  const singular: readonly Travel[] = [quarter, quarter, quarter];
  const freePitch = make(
    members,
    stations,
    pitchGroup,
    undefined,
    pitchedBody,
    singular,
    false,
  );
  const unboundPitch = freePitch.pose("b");
  for (const time of [turnStart, turnMiddle, turnEnd]) {
    const expected: IAutoMovieVector3 = time === turnMiddle
      ? { x: 0, y: -1, z: 0 }
      : forward;
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(
          unboundPitch(time).root!.rotation,
          forward,
        ),
        expected,
        1e-9,
      ),
    );
    assertClearance(members.map((subject) => freePitch.bones(subject)(time)));
  }
  assert.throws(
    () => make(members, stations, pitchGroup, undefined, pitchedBody, singular),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" &&
      error.reason.includes("pitch interval bounded within 45 degrees"),
  );

  const between: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    ...group,
    contacts: [{ ...group.contacts[0]!, start: 0.25 }, group.contacts[1]!],
  };
  assert.throws(
    () => make(members, undefined, between, undefined, body,
      [{ ...own, midVelocity: vector(0.9) }, relay, incoming]),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "groupContacts[0]" &&
      error.reason.includes("contact points"),
  );
  const crossing: ITravel = {
    positions: [origin, vector(0.1, -0.016), vector(0.3), vector(0.6)],
  };
  assert.throws(
    () => make(members, undefined, group, undefined, body, [own, relay, crossing]),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "groupContacts[0]" &&
      error.reason.includes("interpenetrate"),
  );

  assert.throws(
    () => make(members, undefined, group, undefined, body, [1, 1, 0.75]),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("contact points"),
  );
  assert.throws(
    () => make(members, [0, 0.1, 0.4], { members, contacts: group.contacts }),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("interpenetrate"),
  );
  const offMaterial: IAutoMovieMotionHumanBody = {
    ...body,
    surfaces: {
      ...body.surfaces,
      regions: {
        ...body.surfaces.regions,
        hipLeft: {
          ...body.surfaces.regions.hipLeft!,
          point: { x: 0.1, y: 0, z: 0.1 },
        },
        hipRight: {
          ...body.surfaces.regions.hipRight!,
          point: { x: -0.1, y: 0, z: 0.1 },
        },
      },
    },
  };
  assert.throws(
    () => make(members, undefined, group, undefined, offMaterial),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("no corresponding material contact"),
  );
  assert.throws(
    () => make(members, undefined, {
      ...group,
      contacts: [...group.contacts, {
        ...group.contacts[0]!,
        a: { subject: "c", part: "seat", region: "hipLeft" },
        b: { subject: "a", part: "seat", region: "hipRight" },
      }],
    }),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("cycle cannot close"),
  );
  assert.throws(
    () => make(members, undefined, group, 0.5),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("placed span"),
  );

  const roster: string[] = Array.from({ length: 24 }, (_, i) => `performer-${i}`);
  const chain: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    anchor: roster[0]!,
    members: roster,
    contacts: roster.slice(1).map((subject, index) => ({
      a: { ...group.contacts[0]!.a, subject: roster[index]! },
      b: { ...group.contacts[0]!.b, subject },
      start: 0.125,
      end: 1.125,
    })),
  };
  const chainFilm = make(roster, roster.map((_, index) => index * 3), chain, 2, body,
    roster.map(() => ({ ...still, head: nod(0.1) })));
  const playedChain = chainFilm.frame({ people: roster.map((subject) => ({ subject, contacts: true })) });
  assert.ok(playedChain.success);
  for (const time of [0.125001, 0.125, 0.124999, 1.125, 1.124999])
    assert.deepEqual(
      playedChain.value(time).people.map(({ contacts }) => contacts!.active.filter(
        ({ window }) => window.contact.support.kind === "person",
      ).length),
      roster.map((_, index) => time < 0.125 || 1.125 <= time ? 0
        : index === 0 || index === roster.length - 1 ? 1 : 2),
    );

  const first = group.contacts[0]!;
  const overlapping: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    ...group,
    contacts: [
      { ...first, start: 0.625, end: 1.125 },
      first,
      { a: first.b, b: first.a, start: 0.5, end: 0.75 },
      group.contacts[1]!,
    ],
  };
  const hip = body.colliders.segments[0]!;
  const withSpheres = (positions: readonly IAutoMovieVector3[]): IAutoMovieMotionHumanBody => ({
    ...body,
    colliders: {
      ...body.colliders,
      segments: [{
        ...hip,
        shapes: [
          ...hip.shapes,
          ...positions.map((position, i) => ({
            kind: "sphere" as const,
            id: `sphere-${i}`,
            material: "skin" as const,
            radius: 0.1,
            transform: { position, rotation: identity },
          })),
        ],
      }],
    },
  });
  const dense = withSpheres(Array.from({ length: 8 }, () => origin));
  const denseFilm = make(members, undefined, overlapping, 2, dense,
    [still, { ...still, head: nod(0.1) }, still]);
  const playedDense = denseFilm.frame({ people: [{ subject: "b", contacts: true }] });
  assert.ok(playedDense.success);
  const handoffTimes = [0.624999, 0.625, 0.625001];
  const frames = handoffTimes.map((time) => playedDense.value(time));
  assert.deepEqual(frames.map(({ people }) => people[0]!.contacts!.active.filter(
    ({ window }) => window.contact.support.kind === "person",
  ).length), [2, 3, 3]);
  assert.deepEqual(
    frames[1]!.people[0]!.contacts!.events.filter(
      ({ event }) => event.contact.window.contact.support.kind === "person",
    ).map(({ event }) => event.type),
    ["end", "start", "start"],
  );
  for (let i = handoffTimes.length - 1; i >= 0; --i)
    assert.deepEqual(playedDense.value(handoffTimes[i]!), frames[i]);

  // The unlinked outer performers have two coincident radius-0.1 m spheres
  // beyond the rest of the first performer's shapes. The first one must win.
  const far = Array.from({ length: 12 }, (_, index) => vector(1 + index));
  const leftCollision = withSpheres([...far, vector(0.4, 0.4), vector(0.4, 0.4)]);
  const rightCollision = withSpheres([vector(0.4), ...far.map(({ z }) => vector(z + 20))]);
  assert.throws(
    () => make(members, undefined, group, 2, (subject) =>
      subject === "a" ? leftCollision : subject === "c" ? rightCollision : body),
    (error) => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.axis, "groupContacts[0]");
      const value = error.value as {
        first: { subject: string; shape: string };
        second: { subject: string; shape: string };
        time: number;
        distance: number;
      };
      assert.equal(value.first.subject, "a");
      assert.equal(value.first.shape, "sphere-12");
      assert.equal(value.second.subject, "c");
      assert.equal(value.second.shape, "sphere-0");
      assert.equal(value.time, 0.125);
      assert.ok(nclose(value.distance, -0.2, 1e-9));
      return true;
    },
  );

  await assert.rejects(
    film.simulate(
      { start: 0.25, end: 0.5, subjects: ["c"] },
      { kind: "simulated" },
    ),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "window",
  );
}

function hold(
  context: IAutoMovieMotionHumanActionContext<{ end: number; travel?: Travel }>,
): IAutoMovieMotionHumanPrepared {
  const travel: Travel | undefined = context.params.travel;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: travel === undefined || typeof travel === "number"
      ? [
          {
            name: "hold",
            length: context.params.end,
            fixed: true,
            event: false,
          },
        ]
      : [
          { name: "hold", length: 0.25, fixed: true, event: false },
          { name: "middle", length: 0.375, fixed: true, event: false },
          {
            name: "handoff",
            length: context.params.end - 0.625,
            fixed: true,
            event: false,
          },
        ],
  });
  const entered = AutoMovieMotionHumanBase.entered(context, { phases });
  if (travel === undefined)
    return AutoMovieMotionHumanAuthoring.prepare(context, { phases, base: entered, parts: [] });
  const position = { x: 0, y: 0, z: 0 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const yaw: (degrees: number) => typeof rotation = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  );
  const head: IAutoMovieMotionHumanPreparedCurve | undefined = typeof travel === "number"
    ? undefined
    : travel.head;
  const turn: IAutoMovieMotionHumanPreparedCurve | undefined = typeof travel === "number"
    ? undefined
    : travel.rotation;
  const root: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.root(
    context,
    {
      phases,
      keys: typeof travel === "number"
        ? [
            { time: "start", root: { position, rotation } },
            {
              time: "end",
              root: { position: { ...position, z: travel }, rotation },
            },
          ]
        : (["start", "middle", "handoff", "end"] as const).map((time, i) => ({
            time,
            root: {
              position: travel.positions[i]!,
              rotation: yaw(travel.yaw?.[i] ?? 0),
            },
            velocity: time === "middle"
              ? (travel.midVelocity ?? position)
              : position,
          })),
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: {
      ...entered,
      tracks: entered.tracks.filter((track) => track.type !== "root" &&
        (head === undefined || track.type !== "joint" || track.bone !== "head")),
      contacts: [],
    },
    parts: [turn === undefined ? root : {
      ...root,
      tracks: root.tracks.map((track) => track.type === "root" ? { ...track, rotation: turn } : track),
    }, ...(head === undefined ? [] : [preparedMotion.part({
      tracks: [{ type: "joint", bone: "head", blend: "replace", start: 0, end: phases.end, angles: head }],
    })])],
  });
}

type Travel = number | ITravel;

interface ITravel {
  positions: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  midVelocity?: IAutoMovieVector3;
  yaw?: readonly [number, number, number, number];
  rotation?: IAutoMovieMotionHumanPreparedCurve;
  head?: IAutoMovieMotionHumanPreparedCurve;
}
