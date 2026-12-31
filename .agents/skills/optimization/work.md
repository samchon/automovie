# Choose the work

## Method

Determine [demand](#demand) and [accuracy](solving.md#tolerance) first. Skip work that affects no picture, sound, requested result, effect or check.

1. Use the declared inputs and relations. Change only the parts and instants needed to satisfy unmet constraints, staying as close as possible to the declared values.
2. Evaluate a closed form where its conditions hold.
3. Solve only the remaining unknowns and [contact times](solving.md#root-finding).
4. Simulate only affected parts and intervals when preceding methods cannot supply the required response. Include the full interval each response depends on. If only final rest matters, solve for rest.

Choose the sufficient method with the least [total work](measurement.md#judge-the-change). Compare simpler formulas, pruning, [approximation](accuracy.md#approximate), [reuse](reuse.md#decide) and changes of representation.

## Stage

- Compute each required field at the earliest stage that knows its inputs and demand.
- Prepare required curves and indexes once before playback. Limit a time query to locating and evaluating its segment.
- Defer other preparation to first use only if it cannot delay a finding.
- Derive solver keys, splits and steps from the motion and its tolerance, independently of the output frame rate. Keep required frame reads and event times.

## Demand

- Identify the outputs, witnesses and findings each reader needs. Distinguish unrequested values from missing ones. Never report an uncomputed value as zero or success.
- Trace dependencies through the whole declaration AST, model and context across calls. Include validation and observable effects.
- Before method-specific preparation, compute only what decides the method and count that work. Prepare only what the selected method and checks use, preserving required findings for rejected alternatives.
- Describe costly work as data before execution so planners can skip or share it. Never invoke a callback to discover its needs.
- Solve demands, bodies and time spans together only where they constrain one another. Run each calculation after its inputs. Leave independent work unordered.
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
