# Grip closure, shaft contact and tool transport

## Reproduce the failures

On `0d8b3aeaf3`, the [utensil test](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554) reported 12.2° of left wrist error on the upper shaft grip at 0.8 and 2.6 s. The [website run](https://github.com/samchon/automovie/actions/runs/49385631640/job/151995795924) also refused floor strokes for reach, kitchen work for elbow speed and camera use for support clearance. The [profile](https://github.com/samchon/automovie/actions/runs/49385631634/artifacts/16807287293) records `f0935707cc`. Its scene totals cannot establish how much time pickup retries spent in closure.

## Preparation

[Grip acquisition](../../packages/motions/src/internal/grip/prepareAcquisition.ts) binds the site transform, rest socket, outgoing second, posture assembler and bone reader once for one hand and closure. A retry reads its own displayed arm and colliders. Only a change of grip kind requires a new digit solver. Opposed pads use their own material measurement. This follows the dependency split in [MuJoCo mj_forwardSkip](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2653). A later closure or a different action owns a new reader.

For a cylindrical grip, the world contact is the wrist position plus its rotated local contact offset. Subtract the newly rotated offset from that same contact for each trial roll. When the nominal wrist lies past full extension, [reach admission](../../packages/motions/src/internal/limb-chain-placement/prepareAdmitHumanLimbReach.ts) first aligns the radial contact offset with the shoulder-to-site vector projected perpendicular to the shaft. This minimizes the shoulder-to-wrist distance over the roll circle. The plane alignment follows [ozz-animation IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L246-L280). A reachable wrist still needs an admissible elbow and replayable contact. The key search may try more turns on a clamped wrist.

[Support fitting](../../packages/motions/src/internal/held-prop/planHumanHeldSupport.ts) keeps the presenting arm fixed while placing the second hand. The prop pose, lead fingers and arm clearance then use the same pose. Rank ties in metres by multiplying the angular miss in radians by the hand length.

[Tool transport](../../packages/motions/src/internal/tool-use/prepare-tool-playback/retimeToolTransport.ts) reuses the arm planner's [TOPP-RA](https://arxiv.org/abs/1707.07239) timing for a speed refusal on a clear path. If the fixed clock cannot accommodate that time map, try the existing local repair. The replacement must meet the original full-grid bounds, continuous joint rates and working-face checks. A failed repair retains the original refusal.

## Outstanding checks

Run the shaft admission regression and the original utensil, camera, pickup, placement and tool cases with the batch. Compare unchanged compositions and seeds separately from any restaged take. Inspect both grips through the stroke, the camera lens and support through presentation, and the elbow and working point at both joins. Check laundry and dinner through the last placement after the producing actions succeed. No speedup or visual result has been verified.
