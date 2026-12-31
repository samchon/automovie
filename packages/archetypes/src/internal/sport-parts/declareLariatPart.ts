import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { placedPort } from "../part-templates/placedPort";
import { repeatedRow } from "../part-templates/repeatedRow";
import { LARIAT_REFERENCE } from "../sport-implements/LARIAT_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

/** What the hand gives way for each metre the hondo runs in: a circle's rope less that metre. */
const GIVEN: Measure = MEASURE.less(MEASURE.times(2, Math.PI), 1);

/**
 * A lariat laid open on the floor: loop centred over `base`, hondo at its `+Z` edge, spoke to
 * the swinging hand, and coiled tail beyond, with coupled `close` and `draw` slides.
 *
 * A refused count of `turns` leaves out the coils, and one of `lengths` every ring that it
 * divides. The compiler reports it, and the hondo and the spoke stand.
 */
export function declareLariatPart(
  input: AutoMovieArchetypeLariat.IPartParams = {},
): IAutoMoviePartAssembly {
  const diameter: Measure = input.diameter ?? 0.009525;
  const loop: Measure = input.loop ?? 1.2;
  const spoke: Measure = input.spoke ?? 0.9;
  const hondoLength: Measure = input.hondoLength ?? 0.06;
  const coilRadius: Measure = input.coilRadius ?? 0.18;
  const slack: Measure = input.slack ?? LARIAT_REFERENCE.slack;
  const holdLength: Measure = input.holdLength ?? LARIAT_REFERENCE.holdLength;
  const turns: number = input.turns ?? 5;
  const lengths: number = input.lengths ?? 16;
  const rounds = {
    name: "lengths", value: lengths, least: 4,
    reason: "The rope bends round a ring in straight lengths.",
  };
  const coils = {
    name: "turns", value: turns, least: 1,
    reason: "The rope left over lies in a coil.",
  };
  const massKg: Measure = input.massKg ?? 0.6;
  const colors = { ...SPORT_COLORS.lariat, ...input.colors };

  const radius: Measure = MEASURE.times(0.5, diameter);
  const loopRadius: Measure = MEASURE.times(0.5, loop);
  const hondoRadius: Measure = MEASURE.times(0.5, MEASURE.less(hondoLength, diameter));
  const closeTravel: Measure = MEASURE.times(0.5, MEASURE.less(loop, hondoLength));
  const handZ: Measure = MEASURE.plus(MEASURE.times(0.5, MEASURE.plus(loop, hondoLength)), spoke);
  const coilZ: Measure = MEASURE.plus(handZ, MEASURE.plus(slack, coilRadius));
  const hondoY: Measure = MEASURE.plus(hondoRadius, radius);

  const { matter } = input;
  const tailZ = MEASURE.plus(loopRadius, MEASURE.times(0.5, hondoLength));
  const rope = { material: "fabric", color: colors.rope, weight: { type: "allocated" } } as const;
  const cord = matter === undefined ? {} : { yields: { type: "cord" as const, matter } };
  const stack = repeatedRow("spokeAndCoils/coil", AutoMovieArchetypePart.leaf({
    element: {
      ...rope,
      shape: { type: "torus", radius: coilRadius, tube: radius, segments: lengths },
    },
    ports: {},
    ...cord,
    drawing: ROUND_DRESSES.ring,
  }), {
    shape: {
      type: "line", along: "y", align: "min", space: "around",
      length: MEASURE.times(turns, diameter),
    },
    count: turns, first: 0,
  }, []);
  const bodies = {
    loop: {},
    hondo: {
      solids: {
        hondo: {
          material: "fabric",
          color: colors.hondo,
          weight: { type: "allocated" },
          shape: { type: "torus", radius: hondoRadius, tube: radius },
          at: [0, hondoY, loopRadius],
          turn: PART_FRAMES.Y_TO_POS_X_ROLL,
          drawing: ROUND_DRESSES.ring,
        },
      },
      sites: {
        hondo: {
          at: [0, hondoY, loopRadius],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "point" },
        },
        eye: {
          at: [0, hondoY, loopRadius],
          surface: { type: "point" },
        },
        tail: {
          at: [0, hondoY, tailZ],
          surface: { type: "point" },
        },
      },
    },
    spokeAndCoils: {
      sites: {
        spoke: {
          at: [0, radius, handZ],
          surface: { type: "span", length: holdLength, radius: diameter },
        },
      },
    },
  } satisfies Record<string, IStandingBodies.IBody>;
  const body = declareStandingBodies({
    base: "loop",
    bodies: matter === undefined ? bodies : {
      loop: {
        solids: bodies.hondo.solids,
        sites: { ...bodies.hondo.sites, ...bodies.spokeAndCoils.sites },
      },
    },
    joints: matter === undefined ? {
      close: {
        type: "slide",
        parent: "loop",
        child: "hondo",
        at: [0, hondoY, loopRadius],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        range: [0, closeTravel],
      },
      draw: {
        type: "slide",
        parent: "loop",
        child: "spokeAndCoils",
        at: [0, radius, handZ],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: [0, MEASURE.times(GIVEN, closeTravel)],
        drive: "follower",
      },
    } : undefined,
    rig: matter === undefined ? {
      couplings: [
        {
          type: "sum",
          id: "ropeLength",
          terms: [
            { coordinate: { of: "draw" }, factor: 1 },
            { coordinate: { of: "close" }, factor: MEASURE.times(-1, GIVEN) },
          ],
          range: { least: 0, most: 0 },
        },
      ],
    } : undefined,
    totalKg: massKg,
  });
  const ring = (size: Measure) => ({
    type: "torus" as const, radius: size, tube: radius, segments: lengths,
  });
  const opening = AutoMovieArchetypePart.leaf({
    element: { ...rope, shape: ring(loopRadius) },
    ports: {
      anchor: placedPort({
        accepts: "base",
        at: matter === undefined ? [0, 0, 0] : [0, MEASURE.less(hondoY, diameter), loopRadius],
      }),
    },
    ...cord,
    ...(matter === undefined ? {
      form: {
        control: "closing",
        follows: { solid: true, ports: true, mass: "kept" },
        rows: [{ at: 0 }, { at: 1, shape: ring(MEASURE.times(0.5, hondoLength)) }],
      },
    } as const : {}),
  });
  const strand = AutoMovieArchetypePart.leaf({
    element: {
      ...rope,
      shape: {
        type: "strut", radius,
        from: { part: null, offset: { y: hondoY, z: tailZ } },
        to: { part: null, offset: { y: radius, z: matter === undefined ? handZ : MEASURE.plus(handZ, slack) } },
      },
    },
    ports: {
      anchor: placedPort({
        accepts: "base",
        at: matter === undefined ? [0, radius, handZ] : [0, hondoY, tailZ],
      }),
    },
    ...cord,
  });
  const carrier = matter === undefined ? "spokeAndCoils" : "loop";
  const coilPort = placedPort({ at: [0, radius, MEASURE.less(coilZ, coilRadius)] });
  const loopPort = placedPort({ at: [0, diameter, 0] });
  const loopSite = AutoMovieArchetypePart.ref("loop", "loop");
  const coilSite = AutoMovieArchetypePart.ref(carrier, "coils");
  const stackBody: IAutoMoviePartAssembly.IGroupBody = {
    ports: { coils: coilSite },
    sites: { coils: coilSite },
    childSites: {
      [carrier]: {
        coils: {
          frame: coilPort.frame,
          surface: { type: "span", length: holdLength, radius: MEASURE.times(turns, radius) },
        },
      },
    },
    ...(matter === undefined ? {
      childPorts: { [carrier]: { coils: coilPort, "mount/coils": placedPort({ at: [0, 0, coilZ] }) } },
      uses: { coils: AutoMovieArchetypePart.use(stack) },
      joins: { coils: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(carrier, "mount/coils"), AutoMovieArchetypePart.ref("coils", "base")) },
    } : {
      // A loose stack has a resting place but no fixed join holding the cord.
      childPorts: { [carrier]: { coils: coilPort } },
      uses: {
        coils: AutoMovieArchetypePart.use(stack, {
          course: {
            shape: { type: "line", along: "z", align: "min", length: MEASURE.times(2, coilZ), space: "around" },
            count: 1,
          },
        }),
      },
    }),
  };
  const counted: IAutoMoviePartAssembly = {
    ...body,
    groups: [{
      index: "length", count: rounds,
      empty: { groups: [{ index: "coil", count: coils }] },
      atFirst: {
        uses: { "loop/loop": AutoMovieArchetypePart.use(opening) },
        joins: {
          opening: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("loop", matter === undefined ? "loop" : "eye"), AutoMovieArchetypePart.ref("loop/loop", "anchor")),
        },
        ports: { loop: loopSite },
        sites: { loop: loopSite },
        childPorts: { loop: { loop: loopPort } },
        childSites: { loop: { loop: { frame: loopPort.frame, surface: { type: "round", radius: loopRadius } } } },
        groups: [{ index: "coil", count: coils, atFirst: stackBody }],
        ...(matter === undefined ? {
          controls: { closing: AutoMovieArchetypePart.ref("loop/loop", "closing") },
          rig: {
            couplings: [{
              type: "table" as const,
              id: "eyeRadius",
              leader: { of: "close" }, follower: { of: "closing" },
              rows: [{ leader: 0, follower: 0 }, { leader: closeTravel, follower: 1 }],
            }],
          },
        } : {}),
      },
    }],
    uses: { ...body.uses, strand: AutoMovieArchetypePart.use(strand) },
    joins: {
      ...body.joins,
      strand: AutoMovieArchetypePart.fixed(
        matter === undefined ? AutoMovieArchetypePart.ref("spokeAndCoils", "spoke") : AutoMovieArchetypePart.ref("loop", "tail"),
        AutoMovieArchetypePart.ref("strand", "anchor"),
      ),
    },
    ...(matter === undefined ? {
      lines: {
        given: {
          material: "fabric", color: colors.rope, radius: MEASURE.times(0.9, radius),
          from: { at: AutoMovieArchetypePart.ref("hondo", "tail") },
          to: { at: AutoMovieArchetypePart.ref("spokeAndCoils", "spoke") },
        },
      },
    } : {}),
  };
  if (input.length === undefined) return counted;
  // The stated stock covers the eye, open loop, spoke and every turn of the tail.
  // The measured strand extends beyond the hand to the first coil.
  return passedOn(counted, {
    bindings: {
      stock: input.length,
      run: matter === undefined ? spoke : MEASURE.plus(spoke, slack),
      rise: MEASURE.less(hondoY, radius),
      rings: MEASURE.plus(loop, MEASURE.times(2, hondoRadius), MEASURE.times(2, MEASURE.times(turns, coilRadius))),
    },
    draw: {
      family: "lariatStock",
      units: { stock: "m", run: "m", rise: "m", rings: "m", strand: "m" },
      laws: { strand: { type: "distance", offsets: ["run", "rise"] } },
      constraints: [{
        requires: [rounds, coils],
        terms: { strand: 1, rings: Math.PI, stock: -1 },
        maximum: 0,
        reason: "The lariat stock must reach through the eye, loop, spoke and coiled tail.",
      }],
    },
  });
}
