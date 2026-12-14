# A rider's palm and the crossing thigh

[Motion report 49350451597](https://github.com/samchon/automovie/actions/runs/49350451597/job/151877775559) on `546d5aa0c1` records four failed `a-motorcycle-ride` takes in artifact `16789362985`, rows 507–510. Takes 0, 1 and 3 report the right thigh 105.2 mm inside the right hand at 1.213 s. Take 2 reports the hips 26.4 mm inside the right forearm at 1.662 s. The rider then enters the ride standing because the sit failed.

The motorcycle has pedal pegs. Its astride transfer uses the free climb in `HumanMountOnTrajectories`, which already samples the swinging leg on the arm grid. The solver checks arm probes against the body and body witnesses against the arm. The latter produce the `embedded` finding. Repair previously measured only forward probes and sweeps for its clearance threshold, arc direction and swivel ranking. A reverse-only obstruction could therefore miss the arc search entirely.

Repair now includes non-resting reverse depths in millimetres. A solid pair supplies the direction that increases separation. A corner inside the arm instead pushes the arm shape's centre away from that corner. Convert the direction in the parent frame at the observed collision, even when the planned arc apex falls later. Each swivel probe reuses one arm placement for both readings. A losing forward score can skip the reverse query. Additional solid contacts cost work on obstructed spans, bounded for ranking by the same three probe stations. The full evaluator still decides acceptance.

## References

- TrajOpt `23335de0a6828163cebdd165dd440403a96d2dd7`, `trajopt/src/collision_terms.cpp` lines 235 and 311, gives the two moving links opposite signs for the contact normal. Its `problem_description.cpp` line 359 accepts a proposed trajectory as an initial guess.
- ozz-animation `744eb9d99f606eda849acb0b1204f7a3dc20bca1`, `src/animation/runtime/ik_two_bone_job.cc`, computes the pole and chain planes in start-joint space in `ComputeStartJoint`. A swivel selects an elbow plane. The separate collision evaluator establishes clearance.

## Batch verification

The arc regression isolates a corner 1/64 m inside a palm with no forward probes. It asks for a clear alternative with both endpoints preserved and checks that a declared rest alone requests no detour. The four scene takes, exact-solid contacts, timing cost and downstream ride still need batch verification. The historical report identifies the failed checks but does not expose every internal candidate.
