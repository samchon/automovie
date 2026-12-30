# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.update

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepTransport.update](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts), through [transportSweepSpine.ts](../../../src/internal/sweep-form/transportSweepSpine.ts), compiles the authored control polygon and optional frame transport. It calls updateChecked once and throws its reason only if compilation fails.

[IAutoMovieSweepTransport.test.ts](../../../src/geometry/sweep/IAutoMovieSweepTransport.test.ts) provides the repeated control and collapsed spine cases. Distinguish local coincidence from a path with no length. The earlier selection passed 38 cases.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs` and `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#reuses preallocated buffers across repeated updates and queries, skips reflections on planar spines, and matches fresh after edit/undo`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One update compiles the spans. No frame table is required for a position-only transport. No mesh or mass is assembled.
- Shape construction: A spine consists of polynomial spans. Building rings or joining faces would exceed the request.
- Spatial queries: The ordered controls determine adjacency. Point proximity cannot replace consecutive chord lengths.
- Coupling: Knot shares precede the span coefficients. Tangent transport follows the compiled curve only if frames were requested.
- Numerical decisions: Compare the throw on total collapse with the failure returned by updateChecked. An isolated repeated control need not make the path unusable.
- Approximation: The normalization uses control-polygon length. Check stations against the same chord law and the transported axes against refined frames.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Control, knot and segment buffers belong to this handle. A later update rewrites them from current data. Compare point and frame outputs with a fresh transport after moving and restoring an interior control.

- satisfied: false

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.updateChecked

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepTransport.updateChecked](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts), through [transportSweepSpine.ts](../../../src/internal/sweep-form/transportSweepSpine.ts), returns ordered geometry findings with the compiled path, allowing usable paths with local coincidences, reversals or a failed initial seed.

[IAutoMovieSweepTransport.test.ts](../../../src/geometry/sweep/IAutoMovieSweepTransport.test.ts) supplies degenerate controls and seed directions. Compare every finding and its input location under edit and undo. The earlier selection passed 38 cases.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs`. `src/internal/sweep-form/transportSweepSpine.test.ts#a constant section axis needs no sampled transport, including after editing a bend` retains the previous square-root counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Process current controls and endpoint overrides once per update. Omit frame preparation when disabled. No section mesh or mass is computed.
- Shape construction: The spline describes the spine. Its frame table can be omitted on the fixed-axis branch.
- Spatial queries: The compilation follows chord order. The ordered frame samples advance a single span index at most m minus two times for m retained controls. A binary search per sample would repeat decisions already fixed by the preceding sample. No triangle query or spatial pruning determines which controls survive.
- Coupling: Endpoint directions constrain endpoint slopes. A zero sentinel delegates to the spline. Transport uses the resulting tangents in order. For m retained controls, compaction stores m minus one square roots of chord lengths in unassembled slope slots. Each interior slope serves both incident spans before rescaling. Direct endpoint differences avoid forming translated phantom points.
- Numerical decisions: Inspect the reversal cosine and the seed projection relative to seed magnitude. At scale 1e-200 a chord square can vanish, and at 1e200 it can overflow. The [power-of-two](../../../src/internal/binary64/binary64Operations/powerOfTwo.ts) rescaling keeps those products in range. The weld distance follows the scaled coordinates. Positions and total length return to metres while diagnostic points retain authored values. Collapse of every control is a failure. Cross-check with collinear, reversing and bent paths at different scales.
- Approximation: Compare origin, tangent and frame with independent chord and transport evaluations. A finite sample table alone does not bound accumulated twist.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [fixed-axis operation count](../../../src/internal/sweep-form/transportSweepSpine.test.ts) expects 19 square roots for four spans and 31 for eight. Those counts include the replaced phantom-end calculation. For those nonzero chords and the supplied perpendicular seed, n chord lengths, n spacing radicals, one tangent length and two seed lengths predict 2n plus 3 calls. No new count has been measured. A spatially curved path can require a larger reflection table. Retain sufficient capacity across updates, count growth separately from recompilation, and compare restored findings and stations with a fresh handle.

- satisfied: false

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.length

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepTransport.length](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts), through [transportSweepSpine.ts](../../../src/internal/sweep-form/transportSweepSpine.ts), reads the last compiled control-polygon length in metres for chord normalization. A bent polygon and a straight one use the same consecutive distances.

[IAutoMovieSweepTransport.test.ts](../../../src/geometry/sweep/IAutoMovieSweepTransport.test.ts) is the control for scaled and edited spines. Compare with an independent sum of consecutive chord lengths. The earlier selection passed 38 cases.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs` and `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#reuses preallocated buffers across repeated updates and queries, skips reflections on planar spines, and matches fresh after edit/undo`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Return one number. Reading n controls again would require n minus one distances per probe. There are no geometry builds or mass sums.
- Shape construction: Length does not require a fitted surface, section or cap.
- Spatial queries: The result has no query point and no candidate set.
- Coupling: The scalar is already used to normalize the knots. An independent arc-length integral would compute a different quantity.
- Numerical decisions: Check positive length after compacting repeated controls and propagate compilation failure before reading.
- Approximation: The requested polygon length needs no quadrature. Compare scaling against the input polygon in metres.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only update or updateChecked replaces the stored length. Probe before and after a sequence of point and tangent reads and compare an updated and restored polygon with a new handle.

- satisfied: false

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.point

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepTransport.point](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts), through [transportSweepSpine.ts](../../../src/internal/sweep-form/transportSweepSpine.ts), evaluates the centreline at normalized chord position and writes three metres into the destination at the supplied offset.

[IAutoMovieSweepTransport.test.ts](../../../src/geometry/sweep/IAutoMovieSweepTransport.test.ts) covers endpoints and packed writes. Compare a straight spine and a curved span with a direct cubic evaluation. The earlier selection passed 38 cases.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One span supplies three coordinates. Skip tangent, reflection, shape generation and mass work.
- Shape construction: The point follows the compiled polynomial, without a sampled ring or fitted mesh.
- Spatial queries: Clamp the chord coordinate and locate one span among m effective knots. A linear scan can inspect m minus one spans.
- Coupling: All coordinates share one span and local parameter. Interpolation adds local displacement to the first endpoint without combining large absolute Hermite terms. All slope constraints were resolved during update.
- Numerical decisions: Check exact clamping at both ends and untouched neighbouring slots. There is no topological sign predicate.
- Approximation: Compare the value with the generating cubic at a knot and between knots, using the spine extent for position error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the compiled knot and coefficient arrays are needed. Repeated points incur zero table builds. After changing and restoring a control, compare both sides of the affected knot with fresh compilation.

- satisfied: false

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepTransport.tangent](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts), through [transportSweepSpine.ts](../../../src/internal/sweep-form/transportSweepSpine.ts), writes the unit increasing-chord direction. A reversal uses the outgoing direction, so a chord difference across the cusp cannot serve as the reference.

[IAutoMovieSweepTransport.test.ts](../../../src/geometry/sweep/IAutoMovieSweepTransport.test.ts) is the control for direction, clamped ends and sentinel isolation. Include a turn-back with different incoming and outgoing slopes. The earlier selection passed 38 cases.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Evaluate one derivative vector without position or transported axes. No surface or mass work is required.
- Shape construction: This is a direction on the authored path. A finite mesh edge would change it.
- Spatial queries: The knot search chooses the local segment. A nearest-point query would lose station order at a reversal.
- Coupling: Three derivative components share the span coordinate and normalization. The position contribution uses endpoint differences, which cancel any constant translation before evaluation. No iterative direction solve remains.
- Numerical decisions: Check one-sided orientation where speed vanishes and positive alignment on ordinary spans. Compare both endpoint overrides with the compiled slopes.
- Approximation: Compare angular error to the analytic derivative on regular spans. Twist is unconstrained for a tangent alone.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Compiled segments supply all probes after update. Vary the start override and restore its zero sentinel, comparing endpoint and interior directions against fresh handles.

- satisfied: false

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepTransport.frame](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts), through [transportSweepSpine.ts](../../../src/internal/sweep-form/transportSweepSpine.ts), publishes origin, two unit section directions and tangent. A transport compiled without frames throws before writing.

[IAutoMovieSweepTransport.test.ts](../../../src/geometry/sweep/IAutoMovieSweepTransport.test.ts) covers planar and spatial spines and clamping. Compare full bases and destination margins, including an off-table station. The earlier selection passed 38 cases.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs` and `src/geometry/sweep/IAutoMovieSweepTransport.test.ts#reuses preallocated buffers across repeated updates and queries, skips reflections on planar spines, and matches fresh after edit/undo`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A table hit copies stored rows. A fixed-axis or off-table query shares one span lookup across point and tangent, instead of two separate searches. No mesh or mass is needed.
- Shape construction: The returned twelve scalars define the section plane. Sampling the perimeter is a separate operation.
- Spatial queries: The normalized coordinate identifies the preceding table entry directly. A spatial nearest search would be ambiguous at crossings.
- Coupling: A constant coordinate with a matching initial axis and zero span slopes retains the first direction even on a translated plane. Other paths use the stored frame or a final reflection step. The cross of tangent and first direction supplies the second.
- Numerical decisions: Check unit lengths, handedness, exact table boundaries and the disabled-frame exception. No face orientation predicate is involved.
- Approximation: Compare against a finer transport on the same curve, including accumulated twist and displacement of an offset section point. Orthogonality alone cannot establish accuracy.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Frame probes share compiled spans and the optional table. Require zero rebuilds for initial and later probes. Compare after changing and restoring the normal and after alternating planar and spatial paths.

- satisfied: false
