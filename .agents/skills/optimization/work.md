# Choose the work

## Method

Calculate as little as the picture needs. AutoMovie is no simulator of the real world. Take the first way that gives the picture:

1. Skip a result that no output, effect or check uses, or that makes no visible difference.
2. Declare a path, a cycle, a constraint, or a base motion with the target laid on it.
3. Evaluate a closed form whose conditions hold.
4. Solve only for the unknowns that no closed form gives, such as the joints of a rig that reaches a target.
5. Simulate only a response that none of these can show, for the affected parts and interval. If only the final rest is read, solve for that rest.

## Start from the base

- Where the request names a base, such as a declared motion or pose, keep it. Solve only the instants and parts where it misses the request, and stay as near to it as possible.

## Stage

- Compute each value at the first stage that has all its inputs. Judge each field by itself: a moving prop can have fixed dimensions.
- Prepare the minimal curve or indexed structure once from the stage inputs, so reading at a time only locates and evaluates its segment and runs no solve, search, integration or re-preparation.
- Delay a preparation to its first use only if it can give no finding.
- Derive keys, splits and steps from the motion and its tolerance, never from the output frame rate.

## Demand

- Describe costly work as data before running it, so that a planner can skip or share it. Never call a callback to discover what it needs.
- When uses share a value, keep the events, random draws and findings of each use. When you skip a value, only its own findings may disappear.

## Data and traversal

- Reject misses with the cheapest exact witness or bounding test before running a heavy query, such as a cheap geometric witness before a winding number or narrowphase distance.
- Traverse only the active frontier through compact adjacency such as compressed sparse row indices instead of scanning whole meshes, rigs or scenes per step.
- Keep symbolic and intermediate expressions flat, such as linear combinations or indexed arrays, so repeated composition never expands into recursive expression blowup.

## Order

Keep the declared order in sums, ties and findings. Worker count, hash order and completion order never change a result.
