import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** Animals, machines and things that move without a person, each a staged case. */
export const SCENES_BODIES: readonly IScene[] = [
  shown("sailing-steady", "Dinghy on a steady reach", "Wind loads the sail and heels the hull as it makes leeway.", "water-dinghy-reaches"),
  shown("sailing-tack", "Dinghy tacks through the wind", "The hull turns through the wind line and its boom crosses on the tack clock.", "water-dinghy-tacks"),
  shown("aircraft-climb", "Propeller aircraft climb", "A stock aircraft climbs on a straight course with its propeller turning.", "air-aircraft-take-off"),
  shown("aircraft-bank", "Banked aircraft pass", "A powered aircraft banks into a curved pass.", "air-aircraft-pass"),
  shown("helicopter-autorotation", "Helicopter autorotation", "The helicopter flares, levels and settles onto its skids while its main rotor turns.", "air-helicopter-autorotation"),
  shown("bird-wing-binding", "Wings on a prepared course", "The prepared course carries the bird as both wings beat.", "air-flap"),
  shown("bird-walk", "Two-footed bird steps", "A bird alternates its two feet along a straight course.", "gait-strut-bird"),
  shown("fish-tail", "Body and tail wave", "A lateral wave grows toward the fish's tail while the snout stays in place.", "water-fish-hover"),
  shown("snake-serpentine", "Serpentine body wave", "The snake's articulated body carries a wave from head to tail.", "water-snake-crawls"),
  shown("flock", "Birds align in a flock", "The birds turn toward a shared destination while keeping space between neighbours.", "air-flock"),
  shown("hinge", "Articulated throwing arm", "A joint profile raises the trebuchet's arm and its mechanical followers.", "vehicle-trebuchet"),
  shown("mechanism", "Motor-driven arm", "An excavator digs as the motors of its arm move between their rests.", "vehicle-excavator-digs"),
  shown("rolling-ball", "Rolling ball", "The ball rolls forward and slows from rolling resistance.", "flung-ball-rolls-out"),
  shown("sliding-puck", "Sliding puck", "The puck slides and turns slowly until friction brings it to rest.", "flung-puck-slides"),
  shown("spinning-disc", "Disc spin-down", "The disc precesses around its contact and settles flat.", "flung-coin-spins-down"),
  shown("traffic", "Two cars share a lane", "Three cars wait in a lane and move off one after the other, each with its distance to the one ahead.", "vehicle-queue-moves-off"),
  shown("vehicle-drift", "Car countersteers through a slide", "The chassis yaws across the route while the wheels keep rolling.", "vehicle-drifts"),
  shown("vehicle-skid", "Car skids in a straight line", "The locked rear wheels slide on, and the chassis swings a little out of its line.", "vehicle-skids"),
  shown("vehicle-handbrake", "Car turns under the handbrake", "The rear wheels lock while the chassis turns through the slide.", "vehicle-handbrake-turn"),
  shown("spacecraft-slew", "Spacecraft attitude change", "The spacecraft turns between two still orientations without changing its position.", "air-spacecraft-slew"),
  shown("spacecraft-orbit", "Orbit from elements", "The spacecraft follows a part of a circular orbit and points along it.", "air-spacecraft-orbit"),
  shown("spacecraft-launch", "Spacecraft launch", "The craft lifts vertically and pitches over during its first burn.", "air-spacecraft-launch"),
  shown("spacecraft-dock", "Spacecraft docking approach", "The spacecraft aligns with the port and closes along its approach axis.", "air-spacecraft-dock"),
  shown("spacecraft-orbit-state", "Orbit from an entry state", "The spacecraft enters a circular arc and follows it.", "air-spacecraft-orbit"),
  shown("insect-wings", "Insect wing sweep", "The bee hovers while its wings sweep on their root hinges.", "air-hover"),
  shown("guided-flock", "Birds follow a guide", "Four birds keep their places beside and behind one that leads.", "air-flock"),
  school("fish-school", "Fish school between two depths", "Each fish of the school swims its own beat at one depth.", "water-fish-cruise", [[0, 0, 0], [0.3, -0.25, 0.3], [-0.3, -0.35, 0.5], [0.15, -0.7, 0.8], [-0.2, -0.85, 1.1]]),
  school("insect-swarm", "Bees in a swarm", "Bees hover close to one another, each on its own way and with its own heading.", "air-hover", [[0, 0, 0], [0.05, 0.02, 0.4], [-0.04, 0.05, 0.9], [0.02, -0.05, 1.3], [-0.06, -0.03, 0.6]], 137),
  shown("quadruped-pose", "Quadruped posture keys", "The dog raises its head, looks and lowers it again.", "beast-look-up-dog"),
  shown("quadruped-sit", "Dog sits", "The dog settles onto its haunches.", "beast-sit-dog"),
  shown("quadruped-attend", "Dog turns toward a cue", "The dog holds its stance and turns its head when the cue arrives.", "beast-look-aside-dog"),
  shown("quadruped-shake", "Dog shakes in place", "The dog shakes its head and returns to rest with its feet planted.", "beast-shake-dog"),
];

function shown(id: string, title: string, summary: string, name: string): IScene {
  // Nobody is in these cases, so whoever is named plays nothing.
  const plays = { type: "case", name, person: "f-average" } as const;
  return StageBuild.scene({ id: `entity-${id}`, title, summary, setting: "entity", roles: {} }, [{ id, plays }]);
}

/** Several of one kind at a time, each at its own place and with its own begin. */
function school(id: string, title: string, summary: string, name: string, places: readonly (readonly [x: number, z: number, late: number])[], turned: number = 0): IScene {
  return StageBuild.scene({ id: `entity-${id}`, title, summary, setting: "entity", roles: {} }, places.map(([x, z, from], index) => ({
    id: `${id} ${index + 1}`, at: { x, z, yaw: turned * index }, from, plays: { type: "case", name, person: "f-average" },
  })));
}
