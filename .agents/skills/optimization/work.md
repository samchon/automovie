# Choose the work

## Method

Start with an empty execution plan. Trace each [requested result](#demand) back to the least work that produces it at the required [accuracy](solving.md#tolerance). For each pass name the consumer, inputs, interval and observable loss if omitted. Preserve effects whose dependencies are unknown.

1. Use the declared inputs and relations. Change only the parts and instants needed to satisfy unmet constraints, staying as close as possible to the declared values.
2. Evaluate a closed form where its conditions hold.
3. For an explicit geometric query, resolve only the remaining unknowns, including [crossing times](solving.md#root-finding) when requested.

Choose the sufficient method with the least [total work](measurement.md#judge-the-change). Compare simpler formulas, pruning, [approximation](accuracy.md#approximate), [reuse](reuse.md#decide) and changes of representation.

## Animation

- Make sampled motion the default for every action. Name the target frame, arrival time, approach, hold and departure. Author the path and orientation, including anticipation and follow-through. Preserve the intended pace between cues.
- Bind plants, grasps and handovers through [local frames](../3d-modeling/rigging.md#attachments). Follow dependencies from the channels being written. Reading a reference never grants a writer to its subject. Keep the incoming root when only joint axes change.
- Compile the required keys and attachment intervals before playback. Preserve clock dependencies, occurrence identity, authored cuts, event order and findings. Resolve conflicts at their source without moving a fixed target.
- Keep gravity, mass, volume, force, balance, automatic collision response and simulation out of animation, including preparation, verification, imported motion and replay. Never add a simulation mode or use a physical calculation to fill a missing pose. Report missing animation inputs and unsupported effects.
- Keep independent measurements separate from motion generation. Check the published result against the original request without changing the performance to pass a check.

## Stage

- Compute each required field at the earliest stage that knows its inputs and demand.
- Prepare required curves and indexes once before playback. Limit a time query to locating and evaluating its segment.
- Defer other preparation to first use only if it cannot delay a finding.
- Derive animation keys and segment boundaries from authored events, curves and tolerances, independently of the output frame rate. Keep required frame reads and event times.

## Demand

- Identify the outputs, witnesses and findings each reader needs. Distinguish unrequested values from missing ones. Never report an uncomputed value as zero or success.
- Trace dependencies through the whole declaration AST, model and context across calls. Include validation and observable effects.
- Before method-specific preparation, compute only what decides the method and count that work. Prepare only what the selected method and checks use, preserving required findings for rejected alternatives.
- Describe costly work as data before execution so planners can skip or share it. Never invoke a callback to discover its needs.
- Group bodies, channels and time spans only where one result depends on another. Run each calculation after its inputs. Leave independent work unordered.
- Never propose, test or use JavaScript workers for calculations, even for a single request.
- Compute each shared result once per request, even in recursion, and pass it directly to consumers. Preserve each use's events, random draws and findings, omitting only optional findings exclusive to a skipped value.
- Pass valid proofs to reports. Reuse them only for the result, conditions and [interval](accuracy.md#check-an-interval) they cover. Never replay a motion to check what a solve already proved.

## Pending work

- Start only as much work as the consumer can accept. Reuse a buffer only after its last reader finishes. Release owned resources on success, failure and cancellation.
- When a request is superseded, stop its exclusive work at the first safe point. Discard late results without delaying the replacement. Preserve work another consumer needs, required frames and committed effects.

## Representation

- Keep only the order a reader needs. Count directly, select a rank or keep the best candidate when that suffices. Use a membership set only where losing multiplicity and order changes no answer.
- Before packing values, prove the range of every index, count and sentinel. Test both sides of each boundary.
- Build a symmetric part once and transform it for each occurrence. Express repetition by a count and preserve each occurrence's identity.
- Share one topology across a family of shapes with the same connectivity. Add detail only where a view resolves it or a contact or query requires it.

## Data and traversal

- Reject misses with the cheapest exact witness or outward-rounded bound before running a costlier query. Exclude a candidate only from decisions that proof covers.
- Traverse only the active frontier via compact adjacency instead of scanning whole meshes, rigs or scenes per step.
- Keep composed symbolic and intermediate expressions flat using linear combinations or indexed arrays.

## Order

Keep the declared order in sums, ties and findings across execution, hash and completion orders.
