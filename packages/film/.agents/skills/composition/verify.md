# Verify film decisions

Test public data and callable fields through their consumers across unrelated rigs, shapes, scales and axes.

## Edit and delivery

- Exercise fractional frame rates, non-integer durations, exact endpoints and cuts between output frames.
- Compare an isolated shot with the same interval in the edit. Include every sound tail that reaches into that interval.
- Check that take admission and delivery preserve upstream findings.

## Picture

- Compare a direct seek with playback through a moving target cue. Check the relative position and orientation during the hold and the world pose on both sides of release.
- Test with an occluder outside the selected cast, a loose part in front of the lens and a camera move that clips only between two keys.
- Require Film's shared tone curves and film looks to match the `@automovie/render` shaders. Report parity as unverified until tested against the shaders.

## Reuse

- Check take reuse across edits and filter sharing within each mix.
- Require no rebuild for unchanged inputs within the same plan or mix.
- Compare results and findings after undo with those from a fresh compilation.
- [Count](../../../../../.agents/skills/optimization/measurement.md#judge-the-change) these quantities before and after a local edit:
  - shot evaluations
  - alternatives
  - interval evaluations
  - visibility checks
  - kernel preparations
  - take replays
