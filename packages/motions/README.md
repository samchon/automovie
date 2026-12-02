# @automovie/motions

Plans human actions on a person's body and reads the resulting pose at any film second. The package ships action templates, the commands to write new ones and the operators that compose them.

A template is an action law the package ships, such as `walk` or `gesture`. The performance plans each template on the performer's body, skill and seed.

## Use a template

Prepare each body with `@automovie/human`, then append templates with `AutoMovieMotionHumanChain`. Each chain method appends one template, and its parameter type states the units, defaults and refusals.

```ts
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGesture,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

declare const params: IAutoMovieHumanParameters; // the person's measurements

const prepared = AutoMovieHumanCanonicalBody.prepare(params, {
  id: "a",
  mass: 78,
});
const performers: IAutoMovieMotionHumanPerformer[] = [
  {
    subject: "a",
    body: AutoMovieMotionHumanBody.create(
      prepared.skeleton,
      prepared.profile,
      prepared.anthropometry,
    ),
    at: { x: 0, y: 0, z: 0 }, // metres
    yaw: 0, // degrees about +Y; 0 faces +Z
    proficiency: { type: "level", level: "trained" },
  },
];

const take = new AutoMovieMotionHumanPerformance({
  seed: "lobby",
  performers,
  composition: AutoMovieMotionHumanChain.subject("a")
    .stand({ hold: 0.5 })
    .walk({ to: { x: 0, y: 0, z: 2 } })
    .gesture({ ...AutoMovieMotionHumanGesture.WAVE, count: 3 }).node,
});
const pose: IAutoMoviePose = take.pose("a")(1.5);
```

- The constructor plans every action or throws an `AutoMovieMotionHumanRefusal`.
  - Its `kind`, `axis` and `fix` name the value to change.
- Read the take by film second with `pose`, `bones`, `segments` and `instant`.
- A family namespace, such as `AutoMovieMotionHumanStrike`, documents its laws.
  - Spread a preset, such as `AutoMovieMotionHumanStrike.JAB`, into a method.
- Call a template whose name is data with `act(name, params)`.
- Pass a law without a chain method in the performance's `laws`.
  - Call it with `registered(name, params)`.
- Compose with `until`, `over`, `sync`, `with`, `next` and `mutual`.
  - `AutoMovieMotionHumanGrammar.operators` lists them.

The [motion catalogue](https://samchon.github.io/automovie/motions/) shows every shipped template.

## Write a template

A template is data plus calls to public commands and engine primitives. It holds no motion logic of its own.

Commands are the human authoring API: the `AutoMovieMotionHuman<Name>` namespaces such as `Phases`, `Base`, `Reach` and `Grip`. A command that builds takes the law's `context` and returns phases, a base or a part, fitted to the performer's body, skill and seed. A command that reads measures a body, a reach or a target.

Primitives are the body-agnostic kernels of `@automovie/engine`: the `AutoMovieEngine<Name>` namespaces for vectors, quaternions, sampling, curves, kinematics and physics. The commands are built on them. A template calls them to compute the values it passes to commands, such as a target's position.

Use the first form that expresses the action:

1. A row: a shipped template under a new name, with some parameters fixed.
2. A law: `AutoMovieMotionHumanAuthoring.law`, whose `plan` composes commands.

```ts
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanActionRow,
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanStance,
} from "@automovie/motions";

// A row: the shipped stand with its sway fixed at 0.
const quiet = AutoMovieMotionHumanActionRow.of(
  "quiet",
  AutoMovieMotionHumanStance.stand,
  { sway: 0 },
);

// A law: the right index fingertip presses a bell while the head looks at it.
const pressBell = AutoMovieMotionHumanAuthoring.law<{
  bell: IAutoMovieMotionTarget;
}>({
  name: "pressBell",
  interrupts: {},
  plan: (context) => {
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: context.aim(context.params.bell, context.start).point,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "reach",
          length: { type: "transport", reach: 0.5 },
          event: false,
        },
        { name: "press", length: 0.3, still: true },
        { name: "release", length: { type: "transport", reach: 0.5 } },
      ],
    });
    return {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side: "right",
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side: "right", surface: "indexTip" },
                target,
              },
              at: "press",
              until: "release",
            },
          ],
          from: "start",
          back: "end",
        }),
        AutoMovieMotionHumanLook.at(context, {
          phases,
          from: "start",
          to: "end",
          target,
          recruit: "head",
        }),
      ],
      decisive: "press",
    };
  },
});

// Register both, and give them typed chain methods.
const Chain = AutoMovieMotionHumanChain.extend({ pressBell, quiet });
const take = new AutoMovieMotionHumanPerformance({
  seed: "doorbell",
  performers, // as in "Use a template"
  laws: [pressBell, quiet],
  composition: Chain.subject("a")
    .quiet({ hold: 0.6 })
    .pressBell({
      bell: {
        kind: "point",
        frame: "world",
        at: { x: -0.15, y: 1.25, z: 0.45 }, // ahead, right, at hand height
      },
    }).node,
});
```

- Name each phase for the instant it starts at; parts key their stages to it.
- Refuse a bad parameter with `AutoMovieMotionHumanRefusal.Bound.within`.
- Declare cuts to other actions in `interrupts` with `AutoMovieMotionHumanCut`.
- Audit a take with `AutoMovieMotionHumanVerdicts.read`.

## Commands

Each command is the namespace `AutoMovieMotionHuman<Name>`.

| Name | Covers |
| --- | --- |
| `Authoring` | `law` declares a template; `act` and `part` compose its parts |
| `Phases` | The act's phases and named instants on one clock |
| `Base` | What carries the body: stand, seat, kneel, lie, ride, travel |
| `Step` | Whole steps: travel to a frame, capture steps, a stance for a reach |
| `Reach` | A limb through goals and paths, strikes and reach measurement |
| `Grip` | Two-hand and soft grips, a grip's freedom and width, mechanisms |
| `Hand` | Hand shapes, digits closed on a solid, pinches and key presses |
| `Custody` | Who holds a prop: carry, place, give, receive, regrip, launch |
| `Look` | The gaze on a target, recruiting the eyes, head and trunk in turn |
| `Trunk` | Turn, crouch, bow and counterbalance above the legs |
| `Pose` | Whole-body key postures, added angles and the root's keyed path |
| `Foot` | Plant, keep, rock or pivot a foot |
| `Trace` | A hand surface along a path: writing, wiping, sawing |
| `Repeat` | A stroke repeated a whole number of times |
| `Flight` | The body's ballistic arc under gravity |
| `Weapon` | Strikes, feints and a defence's outcome between performers |
| `Cut` | The cuts a template admits into other actions |
| `Frame` | Frames and targets read at a second of the action |
| `Defaults` | The values a law uses when it states none, with their sources |
| `Variation` | How skill, style and the seed vary a movement |

The other commands are `Balance`, `Bearing`, `Bend`, `Clearance`, `Duck`, `Force`, `Guard`, `HandFrame`, `Intercept`, `Limits`, `Meeting`, `Secondary`, `Slot`, `Tool` and `Warp`. Each one's JSDoc states its units and refusals.
