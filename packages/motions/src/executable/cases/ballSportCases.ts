import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBody,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { requireValue } from "./requireValue";

type Kind = IAutoMovieMotionHumanBallSport.Kind;

export namespace ballSportCases {
  export interface ITeamEntry {
    params: Parameters<typeof AutoMovieMotionHumanSport.ballSport>[0];
    aim?: IAutoMovieVector3;
  }
  export interface IStage {
    ballBody?: IAutoMovieBody;
    team?: Partial<Record<Kind, ITeamEntry>>;
    courtDribble?: Parameters<typeof AutoMovieMotionHumanCourt.dribble>[0];
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/ballSportCases.ts",
  line: 43,
  column: 3,
} as const;

const RADIUS = 0.12;
const COURT = [
  "dribbleRelease",
  "chestPass",
  "bouncePass",
  "setShot",
  "handballThrow",
] as const satisfies readonly Kind[];

const KINDS: readonly Kind[] = [
  "dribble",
  "dig",
  "set",
  "throwIn",
  "ready",
  "highHandContest",
  "volleyballServe",
  "volleyballSpike",
  "volleyballBlock",
  "volleyballReceive",
  "volleyballSet",
  ...COURT,
];

function isCourt(kind: Kind): boolean {
  return (COURT as readonly string[]).includes(kind);
}

function basketball(body: IAutoMovieBody): {
  prop: IAutoMovieMotionPerformance.IProp;
  shapes: IAutoMoviePhysicalShape[];
} {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() };
  const shapes: IAutoMoviePhysicalShape[] = [
    { id: "ball", kind: "sphere", material: "rubber", transform: origin, radius: RADIUS },
  ];
  const prop = rigidCaptureProp(
    {
      id: "ball",
      location: LOCATION,
      frame: origin,
      points: {},
      held: { subject: "a", side: "right", site: "grip" },
    },
    "team-basketball",
    body,
    shapes,
    [
      {
        id: "grip",
        kind: "handle",
        grip: "power",
        aperture: 2 * RADIUS,
        extent: null,
        frame: AutoMovieGeometryTransform.identity(),
      },
    ],
  );
  return { prop, shapes };
}

/*
 * Capture cases of the team ball skills from quiet standing.
 */
export function* ballSportCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: ballSportCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const profile = requireValue(compiler.model.product(subject, { type: "profile" }));
      const allBones = profile.segments.map((s) => s.bone) as [AutoMovieHumanoidBone, ...AutoMovieHumanoidBone[]];

      for (const kind of KINDS) {
        const name: string = `team-ball-${kind}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage.team?.[kind], `${name} needs authored ballSport staging.`);
          const props = isCourt(kind)
            ? [basketball(need(stage.ballBody, `${name} needs basketball mass declaration.`)).prop]
            : [];
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "ball",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              props,
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "ballSport",
                location: LOCATION,
                ...AutoMovieMotionHumanSport.ballSport(entry.params),
              }),
            },
            {
              shapes: ["a"],
              keypoints: ["a"],
              polygon: ["a"],
              frames: [
                { type: "site", performer: "a", path: ["palmLeft"] },
                { type: "site", performer: "a", path: ["palmRight"] },
                { type: "site", performer: "a", path: ["crown"] },
                { type: "joint", performer: "a", path: ["leftHand"] },
                { type: "joint", performer: "a", path: ["rightHand"] },
                { type: "joint", performer: "a", path: ["leftLowerArm"] },
                { type: "joint", performer: "a", path: ["rightLowerArm"] },
                { type: "joint", performer: "a", path: ["head"] },
              ],
            },
          );
          const ready = TouchVerdicts.event(reader, "a", "ready", "ballSport");
          const stroke = TouchVerdicts.event(reader, "a", "stroke", "ballSport");
          const strokeStart = TouchVerdicts.event(reader, "a", "strokeStart", "ballSport");
          const strokeEnd = TouchVerdicts.event(reader, "a", "strokeEnd", "ballSport");
          const readFrame = (t: number, type: "joint" | "site", key: string): IAutoMoviePerformanceReader.IFrame => {
            const sample = requireValue(reader.read({ filmSecond: t }));
            const found = sample.performers.find((row) => row.id === "a")?.frames.find(
              (f) => f.type === type && f.path[0] === key,
            );
            if (found === undefined) throw new Error(`Missing ${type} ${key} at ${t} s.`);
            return found;
          };
          const at = (t: number, bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
            readFrame(t, "joint", bone).world.translation;
          const verdicts: IMotionCaptureCase.IVerdict[] = [
            ...everydayVerdicts.standard({ motion, reader }, "a"),
          ];

          switch (kind) {
            case "ready":
            case "highHandContest":
            case "volleyballServe":
            case "volleyballSpike":
            case "volleyballBlock":
            case "volleyballReceive":
            case "volleyballSet":
            case "dribbleRelease":
            case "chestPass":
            case "bouncePass":
            case "setShot":
            case "handballThrow": {
              const deepest = FamilyCaseKit.lowest(
                { motion, reader },
                "a",
                allBones,
                { interval: reader.interval, rate: { numerator: 96, denominator: 1 } },
              );
              verdicts.push(everydayVerdicts.within("deepest point below the floor", Math.max(0, -deepest), 0.01, "mm"));
              if (entry.aim !== undefined) {
                const aim = entry.aim;
                let miss = Infinity;
                if (kind === "bouncePass") {
                  let low = Infinity;
                  let place = requireValue(reader.prop("ball", { filmSecond: stroke })).position;
                  for (let t = stroke; t <= reader.interval.end; t += 1 / 480) {
                    const pos = requireValue(reader.prop("ball", { filmSecond: t })).position;
                    const y = pos.y - RADIUS;
                    if (y > low + 1e-6) break;
                    low = y;
                    place = pos;
                  }
                  miss = Math.hypot(place.x - aim.x, place.z - aim.z, low - aim.y);
                } else {
                  for (let t = stroke; t <= reader.interval.end; t += 1 / 480)
                    miss = Math.min(
                      miss,
                      AutoMovieGeometryVector3.distance(
                        requireValue(reader.prop("ball", { filmSecond: t })).position,
                        aim,
                      ),
                    );
                }
                verdicts.push(everydayVerdicts.within("displayed ball passes its aim", miss, 0.01, "mm"));
              }
              break;
            }
            case "dribble": {
              const lows: number[] = [];
              let last = Infinity;
              let falling = false;
              for (let t = strokeStart; t <= strokeEnd + 1e-9; t += 1 / 96) {
                const time = Math.min(t, strokeEnd);
                const y = readFrame(time, "site", "palmRight").world.translation.y;
                if (y < last) falling = true;
                else if (falling && y > last) {
                  lows.push(Math.max(strokeStart, time - 1 / 96));
                  falling = false;
                }
                last = y;
              }
              verdicts.push({ name: "four pushes", passed: lows.length === 4, detail: `${lows.length} palm drops` });
              let worst = 0;
              for (const t of lows) {
                const n = AutoMovieGeometryQuaternion.rotateVector(
                  readFrame(t, "site", "palmRight").world.rotation,
                  { x: 0, y: 1, z: 0 },
                );
                worst = Math.max(worst, (Math.acos(Math.max(-1, Math.min(1, -n.y))) * 180) / Math.PI);
              }
              verdicts.push(everydayVerdicts.within("palm off straight down at each push", worst, 30, "deg"));
              break;
            }
            case "dig": {
              const apart = AutoMovieGeometryVector3.distance(at(stroke, "leftHand"), at(stroke, "rightHand"));
              verdicts.push(everydayVerdicts.within("wrists apart at stroke", apart, 0.08, "mm"));
              for (const side of ["left", "right"] as const) {
                const d = AutoMovieGeometryVector3.subtract(at(stroke, `${side}Hand`), at(stroke, `${side}LowerArm`));
                const below = (Math.asin(-d.y / AutoMovieGeometryVector3.length(d)) * 180) / Math.PI;
                verdicts.push({
                  name: `${side} forearm 10 to 60 deg below the horizontal`,
                  passed: below >= 10 && below <= 60,
                  detail: `${below.toFixed(1)} deg`,
                });
              }
              break;
            }
            case "set": {
              const crown = readFrame(stroke, "site", "crown").world.translation.y;
              for (const side of ["left", "right"] as const) {
                const wristY = at(stroke, `${side}Hand`).y;
                verdicts.push({
                  name: `${side} wrist above the crown at stroke`,
                  passed: wristY > crown,
                  detail: `${((wristY - crown) * 1000).toFixed(1)} mm`,
                });
                const inward = side === "left" ? -1 : 1;
                const rot = readFrame(stroke, "site", side === "left" ? "palmLeft" : "palmRight").world.rotation;
                const n = AutoMovieGeometryQuaternion.rotateVector(rot, { x: 0, y: 1, z: 0 });
                const f = AutoMovieGeometryQuaternion.rotateVector(rot, { x: 0, y: 0, z: 1 });
                verdicts.push({
                  name: `${side} palm faces up, forward and in at stroke`,
                  passed: n.y > 0 && n.z > 0 && inward * n.x > 0,
                  detail: `(${n.x.toFixed(2)}, ${n.y.toFixed(2)}, ${n.z.toFixed(2)})`,
                });
                verdicts.push({
                  name: `${side} fingers point up, back and out at stroke`,
                  passed: f.y > 0 && f.z < 0 && inward * f.x < 0,
                  detail: `(${f.x.toFixed(2)}, ${f.y.toFixed(2)}, ${f.z.toFixed(2)})`,
                });
              }
              break;
            }
            case "throwIn": {
              for (const side of ["left", "right"] as const)
                verdicts.push({
                  name: `${side} wrist behind the head at ready`,
                  passed: at(ready, `${side}Hand`).z < at(ready, "head").z,
                  detail: `${((at(ready, `${side}Hand`).z - at(ready, "head").z) * 1000).toFixed(1)} mm ahead`,
                });
              let fastest = { speed: 0, v: { x: 0, y: 0, z: 0 } };
              for (let t = strokeStart; t + 1 / 96 <= stroke + 1e-9; t += 1 / 96) {
                const v = AutoMovieGeometryVector3.scale(
                  AutoMovieGeometryVector3.subtract(at(t + 1 / 96, "rightHand"), at(t, "rightHand")),
                  96,
                );
                const speed = AutoMovieGeometryVector3.length(v);
                if (speed > fastest.speed) fastest = { speed, v };
              }
              const angle = (Math.atan2(fastest.v.y, Math.hypot(fastest.v.x, fastest.v.z)) * 180) / Math.PI;
              verdicts.push({
                name: "hands' path rising 20 to 40 deg at their fastest",
                passed: angle >= 20 && angle <= 40,
                detail: `${angle.toFixed(1)} deg at ${fastest.speed.toFixed(2)} m/s`,
              });
              break;
            }
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [[ready, "ready"], [stroke, "stroke"]]),
            verdicts,
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      const dribbleName = `team-ball-court-dribble${suffix}`;
      const dribbleRefusals: IMotionCaptureCase[] = [];
      const dribbleCase = FamilyCaseKit.attempt(dribbleRefusals, dribbleName, (): IMotionCaptureCase => {
        const params = need(stage.courtDribble, "Court dribble case needs authored Court.dribble staging.");
        const { prop, shapes } = basketball(need(stage.ballBody, "Court dribble case needs basketball mass declaration."));
        const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
          compiler,
          {
            name: dribbleName,
            seed: "ball",
            location: LOCATION,
            performers: [{ subject: "a", body: subject }],
            props: [prop],
            composition: AutoMovieMotionHumanChain.subject("a").play({
              id: "dribble",
              location: LOCATION,
              ...AutoMovieMotionHumanCourt.dribble(params),
            }),
          },
          {
            shapes: ["a"],
            keypoints: ["a"],
            polygon: ["a"],
            frames: [{ type: "site", performer: "a", path: ["palmRight"] }],
          },
        );
        return FamilyCaseKit.figures(compiler, reader, cast, {
          name: dribbleName,
          times: TouchVerdicts.times(reader.interval, 0.1, []),
          solids: [FamilyCaseKit.solid(reader, "ball", shapes, 0xd87a28)],
          verdicts: everydayVerdicts.standard({ motion, reader }, "a"),
          diagnostics: warnings,
        });
      });
      if (dribbleCase !== null) yield dribbleCase;
      else yield* dribbleRefusals;
    } finally {
      compiler.close();
    }
  }
}
