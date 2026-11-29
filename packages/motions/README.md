# @automovie/motions

Compose human actions for AutoMovie and sample the resulting poses at any film time. Actions use the performer's body measurements and the scene's named contacts.

## Start

Use Node.js 22.23.2 or later.

```powershell
npm install @automovie/motions @automovie/human
```

Prepare a body with `AutoMovieHumanCanonicalBody.prepare` from `@automovie/human`, then pass its skeleton and profile to `AutoMovieMotionHumanBody.create`. Start a chain with `AutoMovieMotionHumanChain.subject(id)`, add actions and pass the chain's `node` with your performers and seed to `new AutoMovieMotionHumanPerformance`. Read a pose with `performance.pose(id, seconds)`.

## Entry points

| Entry | Use |
| --- | --- |
| `AutoMovieMotionHumanChain` | Sequence actions and express cuts, overlays and timing cues |
| `AutoMovieMotionHumanObject` | Place props and supports with named contacts |
| `AutoMovieMotionHumanMutual` | Compose interactions with roles for multiple performers |
| `AutoMovieMotionHumanActionRow.of`, `AutoMovieMotionHumanChain.extend` | Register new action rows and call them with typed parameters |

## Which API to use

Author every scene with `AutoMovieMotionHumanChain`. Each chain method appends one action, and its documentation links the parameter contract and states the units, the defaults and the refusals of its own fields. Use `chain.act(name, params)` when the action's name is data, such as a name read from a screenplay; it checks the same parameter types.

The family namespaces, such as `AutoMovieMotionHumanGait` and `AutoMovieMotionHumanStrike`, append nothing. Read them for what an action's law documents: its events, timing and limits. Spread their presets, such as `AutoMovieMotionHumanStrike.JAB`, into a chain method's parameters. A law that is not built in, such as `AutoMovieMotionHumanHostage.disarm`, must be registered in the performance's `laws` and called with `chain.registered` or a method from `AutoMovieMotionHumanChain.extend`.

`AutoMovieMotionHumanActions` is the table of built-in laws that the performance dispatches through. Read it to list the built-in actions, but do not call a law's `plan` yourself: it needs the context the performance builds.

Parameter values are not checked while a chain is built. `new AutoMovieMotionHumanPerformance` plans every action and throws an `AutoMovieMotionHumanRefusal` whose `kind` names what to change.

Read each action's type for its parameters and legal cuts. See [composing a performance](https://github.com/samchon/automovie/blob/master/packages/template/scaffold/instructions/.agents/skills/motion/compose/composition.md) and the [motion catalogue](https://samchon.github.io/automovie/motions/).
