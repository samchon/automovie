// The fixture takes the packed comparison (#4159) performs on the baseline and
// on the candidate, written against the public owners both share, in plain
// JavaScript so neither side needs a compile.
//
//   node takes.mjs <body.json> <out.json> [--save <saved.json>] [--play <saved.json>]
//
// It records, for each take, every placed action's timing, every contact
// window and event in film seconds, and every bone's world frame at fixed
// samples; for each refusal case, the refusal's class, kind, axis and message.
// `--save` also writes the first take as a saved take: its JSON composition,
// performer placements and sampled tracks. `--play` rebuilds a saved take from
// its JSON alone, performs it here and records the tracks it plays.
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { readFileSync, writeFileSync } from "node:fs";

const [bodyFile, outFile] = process.argv.slice(2);
const option = (name) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : process.argv[at + 1];
};
const saveFile = option("--save");
const playFile = option("--play");

/** Samples per second of the recorded tracks. */
const RATE = 30;

const fixture = JSON.parse(readFileSync(bodyFile, "utf8"));
const prepared = AutoMovieHumanCanonicalBody.prepare(fixture.params, {
  id: "motions-sdk-compare",
  mass: fixture.mass,
});
const body = AutoMovieMotionHumanBody.create(prepared.skeleton, prepared.profile);

/** A performer placement as a saved take keeps it, without the body. */
const place = (subject, x, z, yaw) => ({
  subject,
  at: { x, y: 0, z },
  yaw,
  proficiency: { level: "trained" },
});
const subject = (name) => AutoMovieMotionHumanChain.subject(name);

/** The takes both sides perform, by id. */
const TAKES = {
  // Actions are appended by name (`act`), the call form both sides share.
  "walk-step": () => ({
    performers: [place("a", 0, 0, 0)],
    composition: subject("a")
      .act("stand", { hold: 0.5, sway: 0 }, "a-ready")
      .act("walk", { to: { x: 0, y: 0, z: 2 } }, "a-walk")
      .act("step", { direction: "forward", steps: 1 }, "a-step")
      .act("stand", { hold: 0.5, sway: 0 }, "a-rest").node,
  }),
  "synced-nod": () => ({
    performers: [place("a", -1, 0, 0), place("b", 1, 0, 0)],
    composition: subject("a")
      .act("walk", { to: { x: -1, y: 0, z: 1.5 } }, "a-walk")
      .act("stand", { hold: 0.6, sway: 0 }, "a-rest")
      .with(
        subject("b")
          // Long enough that the synced nod cuts it rather than waits for it.
          .act("stand", { hold: 3, sway: 0 }, "b-wait")
          .act("gesture", { kind: "nod" }, "b-nod")
          .sync({ of: "a-walk", event: "end" })
          .act("stand", { hold: 0.6, sway: 0 }, "b-rest"),
      ).node,
  }),
};

/** Compositions each side must refuse, by id. */
const REFUSALS = {
  "missing-prop": () => ({
    performers: [place("a", 0, 0, 0)],
    composition: subject("a").act("pickUp", {
      prop: "nothing",
      hand: "right",
      handle: "grip",
    }).node,
  }),
  "unknown-anchor": () => ({
    performers: [place("a", 0, 0, 0)],
    composition: subject("a")
      .act("stand", { hold: 1, sway: 0 })
      .sync({ of: "nowhere", event: "end" }).node,
  }),
  "unregistered-law": () => ({
    performers: [place("a", 0, 0, 0)],
    composition: subject("a").registered("noSuchLaw", {}).node,
  }),
};

/** A performance of a take's placements and composition on this side's body. */
const perform = (seed, take) =>
  new AutoMovieMotionHumanPerformance({
    seed,
    performers: take.performers.map((performer) => ({ ...performer, body })),
    composition: take.composition,
  });

/** Every bone's world frame of every performer at each sample. */
const tracks = (performance, subjects) => {
  const times = [];
  for (let k = 0; k / RATE < performance.duration; ++k) times.push(k / RATE);
  times.push(performance.duration);
  return {
    times,
    bones: Object.fromEntries(
      subjects.map((name) => [
        name,
        times.map((seconds) =>
          Object.fromEntries(
            [...performance.bones(name, seconds)].map(([bone, frame]) => [
              bone,
              [
                frame.worldPosition.x,
                frame.worldPosition.y,
                frame.worldPosition.z,
                frame.worldRotation.x,
                frame.worldRotation.y,
                frame.worldRotation.z,
                frame.worldRotation.w,
              ],
            ]),
          ),
        ),
      ]),
    ),
  };
};

/** The placed actions, their events and contact windows, in film seconds. */
const timeline = (performance, subjects) =>
  Object.fromEntries(
    subjects.map((name) => [
      name,
      performance.segments(name).map((segment) => {
        const at = (share) => segment.start + share * segment.plan.duration;
        return {
          id: segment.id,
          name: segment.name,
          start: segment.start,
          end: segment.end,
          events: segment.plan.events.map((event) => ({
            name: event.name,
            seconds: at(event.share),
          })),
          contacts: segment.plan.contacts.map((contact) => ({
            part: contact.part,
            kind: contact.kind,
            support: contact.support?.kind ?? null,
            from: at(contact.from),
            to: at(contact.to),
          })),
        };
      }),
    ]),
  );

const out = { takes: {}, refusals: {} };
for (const [id, build] of Object.entries(TAKES)) {
  const take = build();
  const subjects = take.performers.map((performer) => performer.subject);
  try {
    const performance = perform(id, take);
    out.takes[id] = {
      duration: performance.duration,
      timeline: timeline(performance, subjects),
      tracks: tracks(performance, subjects),
    };
    if (saveFile !== undefined && id === "walk-step")
      writeFileSync(
        saveFile,
        JSON.stringify({
          id,
          seed: id,
          performers: take.performers,
          composition: take.composition,
          timeline: out.takes[id].timeline,
          tracks: out.takes[id].tracks,
        }),
      );
  } catch (error) {
    out.takes[id] = { error: String(error?.stack ?? error) };
  }
}
for (const [id, build] of Object.entries(REFUSALS)) {
  try {
    perform(id, build());
    out.refusals[id] = null;
  } catch (error) {
    out.refusals[id] = {
      name: error?.constructor?.name ?? null,
      kind: error?.kind ?? null,
      axis: error?.axis ?? null,
      message: String(error?.message ?? error),
    };
  }
}
if (playFile !== undefined) {
  const saved = JSON.parse(readFileSync(playFile, "utf8"));
  const subjects = saved.performers.map((performer) => performer.subject);
  try {
    const performance = perform(saved.seed, saved);
    out.playback = {
      id: saved.id,
      timeline: timeline(performance, subjects),
      tracks: tracks(performance, subjects),
    };
  } catch (error) {
    out.playback = { id: saved.id, error: String(error?.stack ?? error) };
  }
}
writeFileSync(outFile, JSON.stringify(out));
