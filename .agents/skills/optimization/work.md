# Choose the work

## Method

Calculate only what the picture needs. Start with [demand](#demand) and choose the first sufficient method.

1. Skip work that changes no picture, sound, required output, effect or check.

   For geometry or joints alone, skip mass aggregation. A property query, automatic balance or a required check may need total mass or the center of mass. Compute inertia and loads only when used. Never report an uncomputed value as zero. After a mass-only edit, reuse shapes independent of mass.

2. Declare a path, cycle, constraint or base motion with a target.
3. Evaluate a closed form whose conditions hold.
4. Solve only unknowns without closed forms, such as joints reaching a target or the [time of first contact](solving.md#root-finding).
5. Simulate only responses the preceding methods cannot show, limited to affected parts and times. If only final rest matters, solve for it.

For the work that remains, compare all applicable methods by [total work](measurement.md#judge-the-change). Consider [simpler arithmetic](solving.md#simplify), [pruning](solving.md#search), [approximation](accuracy.md#approximate), [reuse](reuse.md#decide) and [representation](#representation).

## Start from the base

- Keep any requested base, such as a motion or pose. Solve only parts and instants where it misses the request, staying as close as possible.

## Stage

- Compute each field at the first stage with all its inputs. A moving prop can have fixed dimensions.
- Prepare the minimal curve or index once from stage inputs. Reading at a time only locates and evaluates the segment, without solving, searching, integrating or preparing again.
- Defer preparation until first use only if it cannot produce findings.
- Derive keys, splits and steps from the motion and its tolerance, never from the output frame rate.

## Demand

- Identify the outputs each reader needs, including witnesses and findings. Distinguish an unrequested value from a requested value that is missing.
- Trace what the whole declaration means for the request, model and context. Follow the dependencies of the result, validation and observable effects across function boundaries. Derive the simplest sufficient computation from those dependencies before preparing inputs specific to any method.
- Choose by total cost. If the choice needs more information, compute only what decides it. Count that work too.
- Prepare only what the chosen method and required checks use. Preserve required diagnostics even for alternatives ruled out before execution.
- Describe costly work as data before execution so planners can skip or share it. Never invoke a callback to discover its needs.
- Solve demands, bodies and time spans together only where they constrain one another. Order a dependent calculation after its inputs and leave independent work unordered. Never propose, test or use JavaScript workers to parallelize a calculation.
- Answer each distinct question once per request, even in recursion. Send the answer and findings directly to every reachable consumer.
- Give reports the proofs that hold for the published result. Never replay a motion to check what a solve already proved.
- Preserve each use's events, random draws and findings when sharing values. Skipping a value may remove only its own findings.

## Pending work

- Start only as much work as the consumer can accept. Reuse a buffer only after its last reader finishes. Release owned resources on success, failure and cancellation.
- When a request is superseded, stop its exclusive work at the first safe point. Discard late results without delaying the replacement. Preserve work another consumer needs, required frames and committed effects.

## Representation

- Keep only the order a reader needs. Count directly, select a rank or keep the best candidate when that suffices. Use a membership set only where losing multiplicity and order changes no answer.
- Before packing values, prove the range of every index, count and sentinel. Test both sides of each boundary. A wrapping count can turn a match into a miss.
- Build a symmetric part once and transform it for each occurrence. Express repetition by a count and preserve each occurrence's identity.
- Share one topology across a family of shapes with the same connectivity. Add detail only where a view resolves it or a contact or query requires it.

## Data and traversal

- Reject misses with the cheapest exact witness or bound before a costly query. For example, try a geometric witness before computing a winding number or narrowphase distance.
- Exclude a candidate only from the decisions the proof covers. A surface that cannot touch can still contribute to a field maximum.
- Traverse only the active frontier via compact adjacency such as compressed sparse row indices. Avoid full mesh, rig or scene scans per step.
- Keep symbolic and intermediate expressions flat, for example as linear combinations or indexed arrays, to prevent recursive expansion under repeated composition.

## Order

Keep the declared order in sums, ties and findings. Worker count, hash order and completion order never change a result.
