# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.IParams

## @evidence contracts/development/common.md#meaningful-documentation

Each optional identifier belongs to the one component the caller creates. The component selects its stock identifier when the caller omits it.

## @evidence contracts/development/design.md#principled-representation

A single scene identifier distinguishes independently placed and carried components. The builder establishes the geometry and its contacts from the fixed stock dimensions.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The author supplies scene identity. The shared producer owns mating dimensions so its separately constructed components fit one another.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.Dimension

## @evidence contracts/development/common.md#meaningful-documentation

The measured member is the component's stock mass in kilograms.

## @evidence contracts/development/design.md#principled-representation

The builder reports mass in the draw record and distributes it over the closed geometric parts for physical use.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The producer exposes mass for motion and physical consumers. Parts and sockets carry the geometry those consumers query.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.HubAffordance

## @evidence contracts/development/common.md#meaningful-documentation

The hub has a wheel seat, an axial fastener seat and a downward contact on the inboard carrier.

## @evidence contracts/development/design.md#principled-representation

Each literal addresses one rigid socket. The flange and pilot place the axial frames and the underside of the carrier places the downward frame.

## @evidence contracts/development/design.md#minimal-and-owned-surface

These sockets let the scene fit the wheel, fastener and lift support without reproducing geometry offsets.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.WheelAffordance

## @evidence contracts/development/common.md#meaningful-documentation

The bore has one axle datum and the tyre has separate left and right shoulder grips.

## @evidence contracts/development/design.md#principled-representation

The open bore fixes the datum. The shoulders fix the grip radii, fitted contact thickness and mirror normals.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One mount lets the scene reattach the same carried wheel. The two grips give each hand its own address.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.FastenerAffordance

## @evidence contracts/development/common.md#meaningful-documentation

The fixed mount and the signed axial turn have separate roles. The drive marks the rotating head's front face.

## @evidence contracts/development/design.md#principled-representation

The crank is the only rotary control and carries both physical parts and the drive frame. Its declared travel is in degrees.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scene places the fastener by its mount, drives its turn once and reads the moving contact from the drive site.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.WrenchAffordance

## @evidence contracts/development/common.md#meaningful-documentation

The cup bottom aligns to the fastener and the shaft's handle supplies a round power grip.

## @evidence contracts/development/design.md#principled-representation

The frame at the recess shares the fastener's axial orientation. The bar centre, radius and line establish the held contact.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The author can position the tool by its contact and constrain a hand by its grip. The rigid tool owns no separate motion state.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.JackAffordance

## @evidence contracts/development/common.md#meaningful-documentation

The degrees of crank turn carry the held handle and the rack's metre travel carries the saddle.

## @evidence contracts/development/design.md#principled-representation

The turn owns the rotary branch and the follower slider owns the lifted column. The handle and saddle retain the frames of those independent spatial branches.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scene authors the crank travel. A support reads the saddle and an actor reads the handle, both from the same articulated state.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub

## @evidence contracts/development/common.md#meaningful-documentation

The fixed model publishes the pilot and fastener frames in metres with a common axle direction. Its underside contact is on the carrier.

## @evidence contracts/development/implementation.md#principled-implementation

A stock box holds a flanged cylinder and its narrower pilot. The wheel plane is the front of the flange, the fastener plane is the front of the pilot and the lift point is the bottom face of the carrier.

## @evidence contracts/development/implementation.md#efficient-algorithms

Three primitives and their sockets are built once. The producer prepares no articulation or time reader for the fixed hub.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence contracts/development/common.md#meaningful-documentation

The separate wheel stands on its tyre and gives the same axle datum as the hub. The two side grips sit on the outside shoulder.

## @evidence contracts/development/implementation.md#principled-implementation

The convex tyre and rim meridians use one 24-sided set of radial cuts for each ring. The pilot clears the bore even at the polygon's apothem. Adjacent cells use identical boundary coordinates. The grips use the cardinal cut and the end of the shoulder bevel.

## @evidence contracts/development/implementation.md#efficient-algorithms

The annular builder evaluates each radial cut once and submits adjacent cuts to the existing convex-cell builder. Each cell's physical volume and displayed mesh come from that same boundary. The rigid wheel consumes no per-frame geometry work.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence contracts/development/common.md#meaningful-documentation

The fastener attaches at its stem end and turns along the model axle. The drive frame is carried at the hex's front.

## @evidence contracts/development/implementation.md#principled-implementation

The stem and closed regular hex share one axis. Their crank carries the parts and the drive together, preserving phase relative to a rotating socket tool.

## @evidence contracts/development/implementation.md#efficient-algorithms

The geometry is built at rest. The standard archetype articulation reads the one signed turn and moves only the two parts and their carried drive.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence contracts/development/common.md#meaningful-documentation

The wrench exposes its recessed cup's mating frame and a grip on the offset bar.

## @evidence contracts/development/implementation.md#principled-implementation

Six wall cells and an end cap define the closed material around the open hex recess. The wrench and the fastener use the same radial phase. The internal hex has one millimetre greater circumradius than the head and the bar's offset clears the outward tyre face.

## @evidence contracts/development/implementation.md#efficient-algorithms

The six cells, cap and rod geometry are generated once. The rigid tool's consumer sets its placement using the existing drive and grip frames.

# src/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence contracts/development/common.md#meaningful-documentation

The floor-standing jack gives its one-turn range, coupled rise and the carried hand and support contacts.

## @evidence contracts/development/implementation.md#principled-implementation

The model has four guide walls around a narrower rack, a fixed base and a rotating crank assembly. The crank rotates the grip about its +Z axle. The ratio of 80 millimetres per revolution corresponds to the pinion pitch circumference and places the saddle through the existing follower slider.

## @evidence contracts/development/implementation.md#efficient-algorithms

The producer measures the bounding contacts and builds their rigid parts once. Sampling uses one authored crank value and the standard affine coupling, then applies separate rigid transforms to the crank and rack branches.
