---
name: composition
description: Preserves the intended action, optics, sound, take admission and delivery plan across edits, and tests them.
---

# Film composition

- Check visibility of the feature carrying the action. Framing a face can still hide an object passing between hands. Include occluders outside the selected cast and all loose parts, including hair and cloth.
- Check framing, visibility and lighting on every output frame of a camera move.
- Place the camera from the displayed second alone. Read speed from motion, never from the difference between frames.
- Compute frame clocks in exact rational arithmetic and round to display seconds last.
- At a cut, identify which side owns each event and which sound or movement continues across it. Preserve intentional delays between a visible cause and its audible effect.
- Use one reverb bus and tail per room with a separate send level for each sound. Trace one reflection unless the room specifies more. The tail covers later reflections.
- Prepare filter and band kernels once per distinct set of inputs across sources and chunks in a mix. Apply one master gain, limit the signal and adjust gain only while measured loudness falls outside the plan's tolerance.
- For a contact without a declared sound, derive sound from its materials. Leave other events without declared sounds silent and name each in a finding. Never choose sounds for them.
- Replay a saved take only if its bytes, anchor and replay inputs match the original. Otherwise recompile from current inputs and name each change.

## Verify

- Test public data and callable fields through their consumers across unrelated rigs, shapes, scales and axes. Compare reverted edits with fresh results and findings. Require no rebuild for unchanged inputs.
- Exercise fractional frame rates such as `24000/1001`, non-integer durations, exact endpoints and cuts between output frames.
- Include an occluder outside the selected cast, a loose part before the lens and a camera move that clips only between two keys.
- Compare an isolated shot with the same interval in context, including the sound tails that reach into it, and verify parity with `@automovie/render` tone and look math where shared.
- Require upstream findings to survive take admission and delivery.
- [Count](../../../../../.agents/skills/optimization/measurement.md) shot evaluations, alternatives, interval evaluations, visibility checks, kernel preparations and take replays before and after a local edit.
