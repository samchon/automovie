# Seated ride preparation

[Motion profile 49350451597](https://github.com/samchon/automovie/actions/runs/49350451597), artifact `16789362985`, records the merge revision `83fbbb1132` for PR head `546d5aa0c1`. Nine takes with `rideSeated` accounted for 314.72 of 552.33 seconds over budget. The four rowing takes accounted for 232.44 seconds. These totals include all preparation and sampling in each take. They do not isolate the cost of the foot check.

## Feet on a moving support

`prepareHumanRideSeatedRide` reads the frame once per posture. The hands, saddle and feet can borrow one lazy articulation read at that film second. Each material point still uses its own reader. A rigid fallback uses the same frame, and a placed foot still receives external articulation values even when the carrier publishes playback. Nothing survives into a second posture read.

`placeRideFeetAdmit` reads the same target that placed each foot when the clamped posture time equals the observation time exactly. An absent target or different second requires a fresh read. Both endpoints and every 24 Hz interval remain in the check. A sliding seat uses both grips to place the torso before the foot observation, so dropping hand targets before assembly would move the pelvis.

The demand includes both feet and each measured socket. Both legs retain their original order because the first failed fit can leave a partial pose. The posture selector can omit subsequent independent arm fits after turning the world goals and admitting the direct joints. Attached goals, planned seeds, digit goals and external constraints retain the complete solve. The drawing and trajectory checks still demand their own channels.

The parent frame rule follows [ozz-animation LocalToModelJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc#L74-L98) and [MuJoCo mj_kinematics](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_core_smooth.c#L64-L104). Those forward passes establish the frame dependencies. AutoMovie also needs its goal dependencies and partial fit order.

## From the door to the wheel

In `car-trip:2` the driver entered the first ride with a right upper arm probe 3.5 mm inside the spine at local time zero. The trajectory fixes that instant. A later waypoint cannot repair it. The seat specified a handhold, but the entry's preferred joints left both arms hanging. The seated support keys now prefer the held arm fitted with the ride's wrist target and elbow pole. The original grip, seat and floor constraints remain in the support solve.

## Verification

The admission tests cover material read counts, reverse reads, rigid fallback, first refusal and different film times. The car entry test checks the terminal steering arm with the trajectory's initial clearance reader. The stock fixture differs from the gallery's exchanged driver. Check all four car trips and rowing takes in the next full run, including shoulder clearance, grip continuity, both support errors and preparation time. The implementation has no measured speedup or verified visual result yet.
