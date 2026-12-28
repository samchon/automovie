# Choose the work

## Method

Determine [demand](#demand) and [accuracy](solving.md#tolerance) first. Skip work that affects no picture, sound, requested result, effect or check.

1. Declare a path, cycle, constraint or base motion with a target. Keep the requested pose or motion wherever it meets the target. Correct only the parts and instants that miss, staying as close as possible to the base.
2. Evaluate a closed form where its conditions hold.
3. Solve only the remaining unknowns, such as joints reaching a target or the [time of first contact](solving.md#root-finding).
4. Simulate only responses these methods cannot show, limited to the affected parts and times. If only final rest matters, solve for it.

Choose the sufficient method with the least [total work](measurement.md#judge-the-change). Compare simpler formulas, pruning, [approximation](accuracy.md#approximate), [reuse](reuse.md#decide) and changes of representation.

## Stage

- Compute each required field at the earliest stage that knows its inputs and demand. A moving prop can have fixed dimensions.
- Prepare required curves and indexes once before playback. A time query only locates and evaluates its segment.
- Defer other preparation to first use only if it cannot delay a finding.
- Derive keys, splits and steps from the motion and its tolerance, never from the output frame rate.

## Demand

- Identify the outputs, witnesses and findings each reader needs. Distinguish unrequested values from missing ones. Never report an uncomputed value as zero or success.
- Trace dependencies through the whole declaration AST, model and context across calls. Include validation and observable effects.
- Before method-specific preparation, compute only what decides the method and count that work.
- Prepare only what the selected method and checks use. Preserve required findings for rejected alternatives. A prescribed path alone needs no mass aggregation. A balance check may need it.
- Describe costly work as data before execution so planners can skip or share it. Never invoke a callback to discover its needs.
- Solve demands, bodies and time spans together only where they constrain one another. Run each calculation after its inputs. Leave independent work unordered.
- Never propose, test or use JavaScript workers to parallelize a calculation.
- Compute each shared result once per request, even in recursion. Pass it directly to consumers with its findings.
- Pass valid proofs to reports. Never replay a motion to check what a solve already proved.
- Preserve each use's events, random draws and findings when sharing results. Omit only optional findings exclusive to a skipped value.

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
